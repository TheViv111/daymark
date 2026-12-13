plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

android {
    namespace = "app.daymark"
    compileSdk = 35
    defaultConfig { applicationId = "app.daymark"; minSdk = 26; targetSdk = 35; versionCode = 3; versionName = "1.0.0" }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

val webFiles = listOf("index.html", "styles.css", "cloud.js", "app.js", "icon.svg", "manifest.webmanifest", "sw.js", "icon-32.png", "icon-192.png", "icon-512.png", "apple-touch-icon.png")
tasks.register<Copy>("copyDaymarkWeb") {
    from(rootProject.projectDir.parentFile)
    into(layout.projectDirectory.dir("src/main/assets/www"))
    include(webFiles)
}
tasks.named("preBuild").configure { dependsOn("copyDaymarkWeb") }
