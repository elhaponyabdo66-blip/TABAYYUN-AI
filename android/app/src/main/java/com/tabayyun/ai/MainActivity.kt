
package com.tabayyun.ai

import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private const val API_URL =
    "https://tabayyun-api.elhaponyabdo66.workers.dev/analyze"

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            MaterialTheme {
                TabayyunApp()
            }
        }
    }
}

@Composable
fun TabayyunApp() {
    var newsText by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var isLoading by remember { mutableStateOf(false) }

    val mainHandler = remember { Handler(Looper.getMainLooper()) }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Spacer(modifier = Modifier.height(35.dp))

            Text(
                text = "تبيّن",
                fontSize = 36.sp,
                color = MaterialTheme.colorScheme.primary
            )

            Text(
                text = "TABAYYUN AI",
                fontSize = 18.sp
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "منصة التحقق من الأخبار السياسية والاقتصادية",
                fontSize = 16.sp
            )

            Spacer(modifier = Modifier.height(30.dp))

            OutlinedTextField(
                value = newsText,
                onValueChange = { newsText = it },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(190.dp),
                enabled = !isLoading,
                label = { Text("أدخل الخبر أو الادعاء") },
                placeholder = {
                    Text("الصق نص الخبر هنا...")
                }
            )

            Spacer(modifier = Modifier.height(18.dp))

            Button(
                onClick = {
                    if (newsText.isBlank()) {
                        result = "يرجى إدخال نص الخبر أولاً."
                    } else {
                        isLoading = true
                        result = "جارٍ إرسال الخبر والبحث والتحليل..."

                        val claim = newsText.trim()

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

                                val responseJson =
                                    JSONObject(responseText)

                                if (status !in 200..299 ||
                                    !responseJson.optBoolean("ok", false)
                                ) {
                                    val message =
                                        responseJson.optString(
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

                                val articles =
                                    responseJson.optJSONArray("articles")

                                val report = buildString {
                                    appendLine("نتيجة التحليل")
                                    appendLine()
                                    appendLine(analysis)

                                    appendLine()
                                    appendLine("حالة البحث")

                                    appendLine(
                                        if (search?.optBoolean("ok") == true) {
                                            "تم العثور على نتائج من GDELT."
                                        } else {
                                            "لم تتوفر نتائج بحث مؤكدة."
                                        }
                                    )

                                    if (search != null) {
                                        val reason =
                                            search.optString("reason")

                                        if (reason.isNotBlank() &&
                                            reason != "null"
                                        ) {
                                            appendLine(reason)
                                        }
                                    }

                                    if (articles != null &&
                                        articles.length() > 0
                                    ) {
                                        appendLine()
                                        appendLine("المصادر المتاحة")

                                        for (i in 0 until articles.length()) {
                                            val article =
                                                articles.optJSONObject(i)
                                                    ?: continue

                                            appendLine()
                                            appendLine(
                                                article.optString("title")
                                            )
                                            appendLine(
                                                article.optString("url")
                                            )
                                            appendLine(
                                                article.optString("date")
                                            )
                                        }
                                    }
                                }

                                mainHandler.post {
                                    result = report
                                    isLoading = false
                                }

                            } catch (error: Exception) {
                                mainHandler.post {
                                    result =
                                        "تعذر تنفيذ التحليل:\n" +
                                        (error.message
                                            ?: "خطأ غير معروف")
                                    isLoading = false
                                }
                            } finally {
                                connection?.disconnect()
                            }
                        }.start()
                    }
                },
                modifier = Modifier.fillMaxWidth(),
                enabled = !isLoading
            ) {
                Text(
                    if (isLoading) "جارٍ التحليل..." else "تحليل الخبر"
                )
            }

            if (isLoading) {
                Spacer(modifier = Modifier.height(15.dp))
                CircularProgressIndicator()
            }

            Spacer(modifier = Modifier.height(15.dp))

            OutlinedButton(
                onClick = {
                    newsText = ""
                    result = ""
                },
                modifier = Modifier.fillMaxWidth(),
                enabled = !isLoading
            ) {
                Text("مسح النص")
            }

            if (result.isNotEmpty()) {
                Spacer(modifier = Modifier.height(25.dp))

                Text(
                    text = "نتيجة المعالجة",
                    fontSize = 20.sp,
                    color = MaterialTheme.colorScheme.primary
                )

                Spacer(modifier = Modifier.height(10.dp))

                Text(
                    text = result,
                    fontSize = 15.sp
                )
            }

            Spacer(modifier = Modifier.height(40.dp))

            Text(
                text = "تبيّن AI © 2026",
                fontSize = 12.sp
            )
        }
    }
}
