plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

import java.util.Properties as JavaProperties

val signingProps = JavaProperties()
val signingFile = file(System.getenv("DAYMARK_SIGNING_FILE") ?: "${System.getProperty("user.home")}/.daymark-signing/daymark.properties")
if (signingFile.exists()) signingFile.inputStream().use { signingProps.load(it) }
val hasSigning = signingProps.containsKey("storePassword")

android {
    namespace = "app.daymark"
    compileSdk = 35
    // Bump versionCode + versionName together with package.json on every release.
    defaultConfig { applicationId = "app.daymark"; minSdk = 26; targetSdk = 35; versionCode = 4; versionName = "1.2.0" }
    signingConfigs {
        create("daymark") {
            if (hasSigning) {
                storeFile = file(signingProps.getProperty("storeFile"))
                storePassword = signingProps.getProperty("storePassword")
                keyAlias = signingProps.getProperty("keyAlias")
                keyPassword = signingProps.getProperty("keyPassword")
            }
        }
    }
    buildTypes {
        debug { if (hasSigning) signingConfig = signingConfigs.getByName("daymark") }
        release {
            isDebuggable = false
            if (hasSigning) signingConfig = signingConfigs.getByName("daymark")
        }
    }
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
