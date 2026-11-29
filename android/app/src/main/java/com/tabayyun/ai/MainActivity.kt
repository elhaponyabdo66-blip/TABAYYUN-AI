
package com.tabayyun.ai

import android.os.Bundle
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
                text = "منصة التحقق من الأخبار السياسية الدولية",
                fontSize = 16.sp
            )

            Spacer(modifier = Modifier.height(30.dp))

            OutlinedTextField(
                value = newsText,
                onValueChange = { newsText = it },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(190.dp),
                label = { Text("أدخل الخبر أو الادعاء السياسي") },
                placeholder = {
                    Text("الصق نص الخبر هنا...")
                }
            )

            Spacer(modifier = Modifier.height(18.dp))

            Button(
                onClick = {
                    result = if (newsText.isBlank()) {
                        "يرجى إدخال نص الخبر أولاً."
                    } else {
                        "تم استلام الخبر. سيُحلّل بعد ربط التطبيق بمحرك الذكاء الاصطناعي ومصادر التحقق."
                    }
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("تحليل الخبر")
            }

            Spacer(modifier = Modifier.height(15.dp))

            OutlinedButton(
                onClick = {
                    newsText = ""
                    result = ""
                },
                modifier = Modifier.fillMaxWidth()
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
