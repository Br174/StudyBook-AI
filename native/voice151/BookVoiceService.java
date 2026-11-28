package __PACKAGE__;
import android.app.*;
import android.content.*;
import android.media.*;
import android.os.*;
import android.speech.tts.*;
import org.json.*;
import java.util.*;
public class BookVoiceService extends Service {
 static StudyBookSpeechPlugin listener;
 static Session pending;
 static BookVoiceService active;
 static class Session {
  final String token,title; final JSONArray queue; final boolean background;
  Session(String token,String title,JSONArray queue,boolean background){this.token=token;this.title=title;this.queue=queue;this.background=background;}
 }
 static void stopCurrent(){pending=null;if(active!=null)active.finish("");}
 static void stopUnlessBackground(){if(pending!=null&&!pending.background)pending=null;if(active!=null&&active.session!=null&&!active.session.background)active.finish("");}
 final Handler main=new Handler(Looper.getMainLooper());
 TextToSpeech tts; AudioManager audio; AudioFocusRequest focus;
 Session session; boolean initialized=false,focused=false,foreground=false;
 int page=0,part=0; String label=""; List<String> parts=Collections.emptyList();
 final AudioManager.OnAudioFocusChangeListener focusListener=change->{if(change<0)main.post(()->finish(""));};
 final Runnable checkCall=new Runnable(){public void run(){
  if(session==null)return;
  int mode=audio.getMode();
  if(mode==AudioManager.MODE_IN_CALL||mode==AudioManager.MODE_RINGTONE||mode==AudioManager.MODE_IN_COMMUNICATION){finish("");return;}
  main.postDelayed(this,400);
 }};
 @Override public void onCreate(){
  super.onCreate();active=this;audio=(AudioManager)getSystemService(AUDIO_SERVICE);
  tts=new TextToSpeech(this,status->main.post(()->{
   if(status!=TextToSpeech.SUCCESS){finish("Voce italiana non disponibile.");return;}
   initialized=true;
   if(tts.setLanguage(Locale.ITALY)<0){finish("Voce italiana non disponibile.");return;}
   tts.setSpeechRate(.98f);
   tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
   tts.setOnUtteranceProgressListener(new UtteranceProgressListener(){
    public void onStart(String id){}
    public void onDone(String id){main.post(()->{if(session!=null&&id.equals(session.token+":"+page+":"+part)){part++;speakNext();}});}
    public void onError(String id){main.post(()->{if(session!=null&&id.equals(session.token+":"+page+":"+part))finish("Lettura vocale interrotta.");});}
   });
   if(session!=null)begin();
  }));
 }
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  if(intent!=null&&"stop".equals(intent.getAction())){finish("");return START_NOT_STICKY;}
  Session next=pending;pending=null;
  if(next==null){if(session==null)stopSelf();return START_NOT_STICKY;}
  if(session!=null){emit(false,"");tts.stop();releaseFocus();}
  session=next;page=0;part=0;label="";parts=Collections.emptyList();
  if(session.background){showNotification();}else if(foreground){stopForeground(true);foreground=false;}
  if(initialized)begin();
  return START_NOT_STICKY;
 }
 void begin(){
  if(session==null)return;
  if(audio.getMode()==AudioManager.MODE_IN_CALL||audio.getMode()==AudioManager.MODE_RINGTONE||audio.getMode()==AudioManager.MODE_IN_COMMUNICATION){finish("");return;}
  if(Build.VERSION.SDK_INT>=26){
   focus=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()).setWillPauseWhenDucked(true).setOnAudioFocusChangeListener(focusListener,main).build();
   focused=audio.requestAudioFocus(focus)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
  }else focused=audio.requestAudioFocus(focusListener,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
  if(!focused){finish("Priorità audio non disponibile.");return;}
  main.removeCallbacks(checkCall);main.post(checkCall);loadPage();
 }
 void loadPage(){
  if(session==null)return;
  if(page>=session.queue.length()){finish("");return;}
  JSONObject item=session.queue.optJSONObject(page);
  if(item==null){finish("Pagina non disponibile.");return;}
  label=item.optString("label","");String text=item.optString("text","").trim();
  parts=new ArrayList<>();part=0;
  while(!text.isEmpty()){
   int max=Math.min(1500,text.length()),cut=max;
   if(max<text.length()){int space=text.lastIndexOf(' ',max);if(space>max/2)cut=space;else if(Character.isHighSurrogate(text.charAt(cut-1)))cut--;}
   parts.add(text.substring(0,cut));text=text.substring(cut).trim();
  }
  emit(true,"");if(session.background)showNotification();speakNext();
 }
 void speakNext(){
  if(session==null)return;
  if(part>=parts.size()){page++;loadPage();return;}
  int result=tts.speak(parts.get(part),TextToSpeech.QUEUE_FLUSH,null,session.token+":"+page+":"+part);
  if(result==TextToSpeech.ERROR)finish("Lettura vocale non riuscita.");
 }
 void emit(boolean playing,String error){if(session!=null&&listener!=null)listener.emit(session.token,label,playing,error);}
 void showNotification(){
  NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
  if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("studybook_voice","Lettura vocale",NotificationManager.IMPORTANCE_LOW));
  Intent stop=new Intent(this,BookVoiceService.class).setAction("stop");
  PendingIntent action=PendingIntent.getService(this,151,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  Intent open=getPackageManager().getLaunchIntentForPackage(getPackageName());
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(this,"studybook_voice"):new Notification.Builder(this);
  b.setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(session.title).setContentText("Lettura vocale"+(label.isEmpty()?"":" · Pagina "+label)).setOngoing(true).setOnlyAlertOnce(true).addAction(android.R.drawable.ic_media_pause,"Stop",action);
  if(open!=null)b.setContentIntent(PendingIntent.getActivity(this,152,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
  startForeground(151,b.build());foreground=true;
 }
 void releaseFocus(){if(focused){if(Build.VERSION.SDK_INT>=26&&focus!=null)audio.abandonAudioFocusRequest(focus);else audio.abandonAudioFocus(focusListener);}focused=false;focus=null;}
 void finish(String error){
  if(session!=null)emit(false,error);
  session=null;main.removeCallbacks(checkCall);if(tts!=null)tts.stop();releaseFocus();
  if(foreground){stopForeground(true);foreground=false;}stopSelf();
 }
 @Override public void onTaskRemoved(Intent root){finish("");super.onTaskRemoved(root);}
 @Override public void onDestroy(){if(session!=null)emit(false,"");session=null;main.removeCallbacksAndMessages(null);releaseFocus();if(tts!=null){tts.stop();tts.shutdown();}if(active==this)active=null;super.onDestroy();}
 @Override public IBinder onBind(Intent intent){return null;}
}
