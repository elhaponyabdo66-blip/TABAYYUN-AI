
package com.tabayyun.ai

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private const val API_URL =
    "https://tabayyun-api.elhaponyabdo66.workers.dev/analyze"

private val Navy = Color(0xFF17263D)
private val Gold = Color(0xFFC6A45C)
private val Background = Color(0xFFF7F7F5)
private val UserBubble = Color(0xFFECEDEB)
private val TextDark = Color(0xFF202124)
private val TextMuted = Color(0xFF777B80)
private val BorderColor = Color(0xFFE4E5E2)

private val TabayyunColors = lightColorScheme(
    primary = Navy,
    onPrimary = Color.White,
    secondary = Gold,
    background = Background,
    surface = Color.White,
    onSurface = TextDark
)

data class ArticleItem(
    val title: String,
    val url: String,
    val source: String,
    val date: String,
    val provider: String
)

data class ChatMessage(
    val text: String,
    val isUser: Boolean,
    val searchSummary: String = "",
    val articles: List<ArticleItem> = emptyList()
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            MaterialTheme(colorScheme = TabayyunColors) {
                TabayyunApp()
            }
        }
    }
}

@Composable
fun TabayyunApp() {
    var newsText by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    val messages = remember {
        mutableStateListOf<ChatMessage>()
    }

    val mainHandler = remember {
        Handler(Looper.getMainLooper())
    }

    val listState = rememberLazyListState()

    LaunchedEffect(messages.size, isLoading) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(
                messages.size - 1
            )
        }
    }

    fun sendMessage() {
        val claim = newsText.trim()

        if (claim.isBlank() || isLoading) return

        messages.add(
            ChatMessage(
                text = claim,
                isUser = true
            )
        )

        newsText = ""
        isLoading = true

        Thread {
            var connection: HttpURLConnection? = null

            try {
                connection = (URL(API_URL)
                    .openConnection() as HttpURLConnection).apply {

                    requestMethod = "POST"
                    connectTimeout = 15000
                    readTimeout = 90000
                    doOutput = true

                    setRequestProperty(
                        "Content-Type",
                        "application/json; charset=utf-8"
                    )

                    setRequestProperty(
                        "Accept",
                        "application/json"
                    )
                }

                val requestBody = JSONObject()
                    .put("text", claim)
                    .put("dialect", "العربية الواضحة")
                    .toString()

                connection.outputStream.use { output ->
                    output.write(
                        requestBody.toByteArray(Charsets.UTF_8)
                    )
                }

                val status = connection.responseCode

                val responseText = (
                    if (status in 200..299) {
                        connection.inputStream
                    } else {
                        connection.errorStream
                    }
                )?.bufferedReader()?.use {
                    it.readText()
                } ?: ""

                val responseJson = JSONObject(responseText)

                if (
                    status !in 200..299 ||
                    !responseJson.optBoolean("ok", false)
                ) {
                    val message = responseJson.optString(
                        "details",
                        responseJson.optString(
                            "error",
                            "فشل تنفيذ التحليل."
                        )
                    )

                    throw Exception(message)
                }

                val analysis =
                    responseJson.optString("analysis")

                if (analysis.isBlank()) {
                    throw Exception(
                        "الخادم لم يُرجع تقرير التحليل."
                    )
                }

                val search =
                    responseJson.optJSONObject("search")

                val articlesArray =
                    responseJson.optJSONArray("articles")

                val providers = mutableListOf<String>()

                val providersArray =
                    search?.optJSONArray("providers")

                if (providersArray != null) {
                    for (i in 0 until providersArray.length()) {
                        providers.add(
                            providersArray.optString(i)
                        )
                    }
                } else {
                    val oldProvider =
                        search?.optString("provider") ?: ""

                    if (oldProvider.isNotBlank()) {
                        providers.add(oldProvider)
                    }
                }

                val articleList = mutableListOf<ArticleItem>()

                if (articlesArray != null) {
                    for (i in 0 until articlesArray.length()) {
                        val article =
                            articlesArray.optJSONObject(i)
                                ?: continue

                        articleList.add(
                            ArticleItem(
                                title = article.optString("title"),
                                url = article.optString("url"),
                                source = article.optString("source"),
                                date = article.optString("date"),
                                provider = article.optString("provider")
                            )
                        )
                    }
                }

                val count = search?.optInt(
                    "count",
                    articleList.size
                ) ?: articleList.size

                val searchSummary = buildString {
                    append("نتائج البحث: $count")

                    if (providers.isNotEmpty()) {
                        append("\nمحركات البحث: ")
                        append(providers.joinToString("، "))
                    }

                    val reason = search?.optString("reason") ?: ""

                    if (reason.isNotBlank() && reason != "null") {
                        append("\n")
                        append(reason)
                    }

                    if (search?.optBoolean("ok") != true) {
                        append("\nلم يؤكد الخادم نجاح البحث.")
                    }
                }

                mainHandler.post {
                    messages.add(
                        ChatMessage(
                            text = analysis,
                            isUser = false,
                            searchSummary = searchSummary,
                            articles = articleList
                        )
                    )

                    isLoading = false
                }

            } catch (error: Exception) {
                mainHandler.post {
                    messages.add(
                        ChatMessage(
                            text = "تعذر تنفيذ التحليل:\n\n" +
                                (error.message ?: "خطأ غير معروف"),
                            isUser = false
                        )
                    )

                    isLoading = false
                }

            } finally {
                connection?.disconnect()
            }
        }.start()
    }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = Background
    ) {
        Column(
            modifier = Modifier.fillMaxSize()
        ) {

            // الشريط العلوي
            TopBar(
                onNewChat = {
                    if (!isLoading) {
                        messages.clear()
                        newsText = ""
                    }
                }
            )

            HorizontalDivider(color = BorderColor)

            // منطقة المحادثة
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) {
                if (messages.isEmpty()) {

                    WelcomeScreen(
                        onSuggestion = {
                            newsText = it
                        }
                    )

                } else {

                    LazyColumn(
                        state = listState,
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(
                                horizontal = 14.dp
                            ),
                        contentPadding = PaddingValues(
                            top = 20.dp,
                            bottom = 24.dp
                        ),
                        verticalArrangement = Arrangement.spacedBy(22.dp)
                    ) {
                        items(messages) { message ->
                            MessageItem(message)
                        }

                        if (isLoading) {
                            item {
                                LoadingMessage()
                            }
                        }
                    }
                }
            }

            // منطقة الكتابة الثابتة أسفل الشاشة
            InputArea(
                value = newsText,
                onValueChange = {
                    newsText = it
                },
                onSend = {
                    sendMessage()
                },
                enabled = !isLoading
            )

            Text(
                text = "تبيّن قد يخطئ. تحقق من المصادر قبل اعتماد النتائج.",
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Background)
                    .padding(
                        top = 5.dp,
                        bottom = 9.dp
                    ),
                color = TextMuted,
                fontSize = 10.sp,
                textAlign = TextAlign.Center
            )
        }
    }
}

@Composable
fun TopBar(
    onNewChat: () -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color.White)
            .padding(
                horizontal = 17.dp,
                vertical = 13.dp
            ),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .background(
                        Navy,
                        RoundedCornerShape(12.dp)
                    ),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "ت",
                    color = Gold,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold
                )
            }

            Column {
                Text(
                    text = "تبيّن",
                    color = Navy,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold
                )

                Text(
                    text = "TABAYYUN AI",
                    color = Gold,
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 1.sp
                )
            }
        }

        Surface(
            modifier = Modifier.clickable {
                onNewChat()
            },
            shape = RoundedCornerShape(20.dp),
            color = Background,
            border = androidx.compose.foundation.BorderStroke(
                1.dp,
                BorderColor
            )
        ) {
            Row(
                modifier = Modifier.padding(
                    horizontal = 13.dp,
                    vertical = 9.dp
                ),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "＋",
                    color = Navy,
                    fontSize = 18.sp
                )

                Spacer(modifier = Modifier.width(5.dp))

                Text(
                    text = "محادثة جديدة",
                    color = Navy,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }
    }
}

@Composable
fun WelcomeScreen(
    onSuggestion: (String) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 22.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {

        Box(
            modifier = Modifier
                .size(72.dp)
                .background(
                    Navy,
                    RoundedCornerShape(24.dp)
                ),
            contentAlignment = Alignment.Center
        ) {
            Text(
                text = "ت",
                color = Gold,
                fontSize = 43.sp,
                fontWeight = FontWeight.Bold
            )
        }

        Spacer(modifier = Modifier.height(19.dp))

        Text(
            text = "ما الذي تريد التحقق منه؟",
            fontSize = 23.sp,
            fontWeight = FontWeight.Bold,
            color = Navy,
            textAlign = TextAlign.Center
        )

        Spacer(modifier = Modifier.height(9.dp))

        Text(
            text = "حلّل الأخبار السياسية والاقتصادية،\nوافهم ما وراء الأحداث.",
            fontSize = 14.sp,
            color = TextMuted,
            textAlign = TextAlign.Center,
            lineHeight = 23.sp
        )

        Spacer(modifier = Modifier.height(29.dp))

        SuggestionCard(
            title = "تحقق من خبر",
            description = "افحص الادعاء وقارن المصادر المتاحة",
            onClick = {
                onSuggestion(
                    "تحقق من صحة هذا الخبر، وابحث عن الأدلة والمصادر المؤيدة والمعارضة."
                )
            }
        )

        Spacer(modifier = Modifier.height(10.dp))

        SuggestionCard(
            title = "حلّل حدثًا سياسيًا",
            description = "افهم الأطراف والمصالح والخلفيات",
            onClick = {
                onSuggestion(
                    "حلّل هذا الحدث سياسيًا، واشرح الأطراف والمصالح والخلفيات."
                )
            }
        )

        Spacer(modifier = Modifier.height(10.dp))

        SuggestionCard(
            title = "حلّل خبرًا اقتصاديًا",
            description = "ادرس التأثيرات والنتائج المحتملة",
            onClick = {
                onSuggestion(
                    "حلّل هذا الخبر اقتصاديًا، واشرح أسبابه وتأثيراته المحتملة."
                )
            }
        )
    }
}

@Composable
fun SuggestionCard(
    title: String,
    description: String,
    onClick: () -> Unit
) {
    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .clickable {
                onClick()
            },
        shape = RoundedCornerShape(15.dp),
        color = Color.White,
        border = androidx.compose.foundation.BorderStroke(
            1.dp,
            BorderColor
        )
    ) {
        Column(
            modifier = Modifier.padding(14.dp)
        ) {
            Text(
                text = title,
                color = Navy,
                fontSize = 14.sp,
                fontWeight = FontWeight.Bold
            )

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = description,
                color = TextMuted,
                fontSize = 12.sp
            )
        }
    }
}

@Composable
fun MessageItem(
    message: ChatMessage
) {
    if (message.isUser) {

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.Start
        ) {
            Surface(
                color = UserBubble,
                shape = RoundedCornerShape(
                    topStart = 18.dp,
                    topEnd = 18.dp,
                    bottomEnd = 5.dp,
                    bottomStart = 18.dp
                )
            ) {
                Text(
                    text = message.text,
                    modifier = Modifier
                        .widthIn(max = 290.dp)
                        .padding(14.dp),
                    color = TextDark,
                    fontSize = 15.sp,
                    lineHeight = 24.sp
                )
            }
        }

    } else {

        Column(
            modifier = Modifier.fillMaxWidth()
        ) {

            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box(
                    modifier = Modifier
                        .size(30.dp)
                        .background(
                            Navy,
                            CircleShape
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "ت",
                        color = Gold,
                        fontWeight = FontWeight.Bold,
                        fontSize = 18.sp
                    )
                }

                Spacer(modifier = Modifier.width(9.dp))

                Text(
                    text = "تبيّن",
                    color = Navy,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp
                )

                Spacer(modifier = Modifier.width(7.dp))

                Text(
                    text = "تحليل",
                    color = Gold,
                    fontSize = 11.sp
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            SelectionContainer {
                Text(
                    text = message.text,
                    modifier = Modifier.fillMaxWidth(),
                    color = TextDark,
                    fontSize = 15.sp,
                    lineHeight = 27.sp
                )
            }

            if (message.searchSummary.isNotBlank()) {
                Spacer(modifier = Modifier.height(17.dp))

                SearchInfoCard(
                    summary = message.searchSummary
                )
            }

            if (message.articles.isNotEmpty()) {
                Spacer(modifier = Modifier.height(17.dp))

                Text(
                    text = "المصادر المتاحة",
                    color = Navy,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold
                )

                Spacer(modifier = Modifier.height(9.dp))

                message.articles.forEachIndexed { index, article ->
                    ArticleCard(
                        article = article,
                        number = index + 1
                    )

                    Spacer(modifier = Modifier.height(8.dp))
                }
            }
        }
    }
}

@Composable
fun SearchInfoCard(
    summary: String
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(13.dp),
        color = Color(0xFFF0F2F4),
        border = androidx.compose.foundation.BorderStroke(
            1.dp,
            BorderColor
        )
    ) {
        Column(
            modifier = Modifier.padding(13.dp)
        ) {
            Text(
                text = "معلومات البحث",
                color = Navy,
                fontWeight = FontWeight.Bold,
                fontSize = 13.sp
            )

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = summary,
                color = TextMuted,
                fontSize = 12.sp,
                lineHeight = 20.sp
            )
        }
    }
}

@Composable
fun ArticleCard(
    article: ArticleItem,
    number: Int
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = Color.White,
        border = androidx.compose.foundation.BorderStroke(
            1.dp,
            BorderColor
        )
    ) {
        Column(
            modifier = Modifier.padding(12.dp)
        ) {
            Text(
                text = "$number. ${article.title}",
                color = Navy,
                fontWeight = FontWeight.SemiBold,
                fontSize = 13.sp,
                lineHeight = 21.sp
            )

            if (article.source.isNotBlank()) {
                Spacer(modifier = Modifier.height(5.dp))

                Text(
                    text = "المصدر: ${article.source}",
                    color = TextMuted,
                    fontSize = 11.sp
                )
            }

            if (article.provider.isNotBlank()) {
                Text(
                    text = "محرك البحث: ${article.provider}",
                    color = Gold,
                    fontSize = 11.sp
                )
            }

            if (article.date.isNotBlank()) {
                Text(
                    text = "التاريخ: ${article.date}",
                    color = TextMuted,
                    fontSize = 11.sp
                )
            }

            if (article.url.isNotBlank()) {
                Spacer(modifier = Modifier.height(5.dp))

                SelectionContainer {
                    Text(
                        text = article.url,
                        color = Color(0xFF326B9B),
                        fontSize = 11.sp,
                        lineHeight = 17.sp
                    )
                }
            }
        }
    }
}

@Composable
fun LoadingMessage() {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        CircularProgressIndicator(
            modifier = Modifier.size(21.dp),
            color = Gold,
            strokeWidth = 2.dp
        )

        Spacer(modifier = Modifier.width(11.dp))

        Text(
            text = "يبحث تبيّن في المصادر ويحلل النتائج...",
            color = TextMuted,
            fontSize = 13.sp
        )
    }
}

@Composable
fun InputArea(
    value: String,
    onValueChange: (String) -> Unit,
    onSend: () -> Unit,
    enabled: Boolean
) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = Color.White,
        shadowElevation = 5.dp
    ) {
        Column(
            modifier = Modifier.padding(
                horizontal = 13.dp,
                vertical = 11.dp
            )
        ) {

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(
                        1.dp,
                        BorderColor,
                        RoundedCornerShape(23.dp)
                    )
                    .padding(
                        start = 13.dp,
                        end = 8.dp,
                        top = 7.dp,
                        bottom = 7.dp
                    ),
                verticalAlignment = Alignment.Bottom
            ) {

                OutlinedTextField(
                    value = value,
                    onValueChange = onValueChange,
                    modifier = Modifier.weight(1f),
                    enabled = enabled,
                    placeholder = {
                        Text(
                            "اسأل تبيّن عن خبر أو حدث...",
                            fontSize = 14.sp,
                            color = TextMuted
                        )
                    },
                    minLines = 1,
                    maxLines = 5,
                    textStyle = LocalTextStyle.current.copy(
                        fontSize = 15.sp,
                        lineHeight = 23.sp
                    ),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color.Transparent,
                        unfocusedBorderColor = Color.Transparent,
                        disabledBorderColor = Color.Transparent,
                        focusedContainerColor = Color.Transparent,
                        unfocusedContainerColor = Color.Transparent
                    )
                )

                Spacer(modifier = Modifier.width(5.dp))

                Box(
                    modifier = Modifier
                        .padding(bottom = 4.dp)
                        .size(42.dp)
                        .background(
                            if (enabled && value.isNotBlank()) {
                                Navy
                            } else {
                                Color(0xFFB8BCC1)
                            },
                            CircleShape
                        )
                        .clickable(
                            enabled = enabled && value.isNotBlank()
                        ) {
                            onSend()
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "↑",
                        color = Color.White,
                        fontSize = 27.sp,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Spacer(modifier = Modifier.height(7.dp))

            Text(
                text = "متخصص في الشؤون السياسية والاقتصادية",
                modifier = Modifier.fillMaxWidth(),
                color = TextMuted,
                fontSize = 10.sp,
                textAlign = TextAlign.Center
            )
        }
    }
}
