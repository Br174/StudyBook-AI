import { readFile, writeFile } from 'node:fs/promises';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
const gradlePath = 'android/app/build.gradle';
const versionCode = Math.max(1, Number(process.env.STUDYBOOK_VERSION_CODE || process.env.GITHUB_RUN_NUMBER || 1));
const versionName = String(process.env.STUDYBOOK_VERSION_NAME || `0.1.${versionCode}`);

let manifest = await readFile(manifestPath, 'utf8');
if (!manifest.includes('android.permission.CAMERA')) {
  manifest = manifest.replace(
    /<manifest([^>]*)>/,
    '<manifest$1>\n    <uses-permission android:name="android.permission.CAMERA" />',
  );
}
// LAB151: generated native project gets the same private voice service every build.
const appId=process.env.STUDYBOOK_APPLICATION_ID||'it.studybook.ai.lab';
const javaRoot='android/app/src/main/java/'+appId.replaceAll('.','/');
for(const name of ['StudyBookSpeechPlugin','BookVoiceService']){
 const java=(await readFile('native/voice151/'+name+'.java','utf8')).replaceAll('__PACKAGE__',appId);
 await writeFile(javaRoot+'/'+name+'.java',java);
}
const activityPath=javaRoot+'/MainActivity.java';
let activity=await readFile(activityPath,'utf8');
if(!activity.includes('registerPlugin(StudyBookSpeechPlugin.class)')){
 if(!/public class MainActivity extends BridgeActivity\s*\{/u.test(activity))throw Error('MainActivity inattesa');
 activity=activity.replace(/public class MainActivity extends BridgeActivity\s*\{/u,'public class MainActivity extends BridgeActivity {\n  @Override public void onCreate(android.os.Bundle savedInstanceState){\n    registerPlugin(StudyBookSpeechPlugin.class);\n    super.onCreate(savedInstanceState);\n  }');
 await writeFile(activityPath,activity);
}
if(!manifest.includes('BookVoiceService')){
 manifest=manifest.replace('</application>','<service android:name=".BookVoiceService" android:exported="false" android:foregroundServiceType="mediaPlayback" android:stopWithTask="true" />\n    </application>');
 manifest=manifest.replace('</manifest>','<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />\n    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />\n    <queries><intent><action android:name="android.intent.action.TTS_SERVICE" /></intent></queries>\n</manifest>');
}
await writeFile(manifestPath, manifest);

let gradle = await readFile(gradlePath, 'utf8');
gradle = gradle
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${versionName}"`);
await writeFile(gradlePath, gradle);

console.log(JSON.stringify({
  ok: true,
  appId: process.env.STUDYBOOK_APPLICATION_ID || 'it.studybook.ai.lab',
  versionCode,
  versionName,
  cameraPermission: true,
}, null, 2));
