
# TABAYYUN AI ProGuard Rules

# Keep Kotlin metadata
-keep class kotlin.Metadata { *; }

# Keep application classes
-keep class com.tabayyun.ai.** { *; }

# Preserve annotations
-keepattributes *Annotation*
