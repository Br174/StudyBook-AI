package __PACKAGE__;
import android.content.Intent;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
@CapacitorPlugin(name="StudyBookSpeech")
public class StudyBookSpeechPlugin extends Plugin {
 @Override public void load(){BookVoiceService.listener=this;}
 void emit(String token,String label,boolean playing,String error){
  JSObject event=new JSObject();event.put("token",token);event.put("label",label);
  event.put("playing",playing);event.put("error",error);notifyListeners("speechState",event);
 }
 @PluginMethod public void start(PluginCall call){
  JSONArray queue=call.getArray("queue");String token=call.getString("token","");
  if(queue==null||queue.length()==0||token.isEmpty()){call.reject("Nessun testo da leggere.");return;}
  boolean bg=Boolean.TRUE.equals(call.getBoolean("background",false));
  String title=call.getString("title","StudyBook AI");
  getActivity().runOnUiThread(()->{
   try{
    BookVoiceService.pending=new BookVoiceService.Session(token,title,queue,bg);
    Intent intent=new Intent(getContext(),BookVoiceService.class).setAction("start");
    if(bg&&Build.VERSION.SDK_INT>=26)getContext().startForegroundService(intent);
    else getContext().startService(intent);
    call.resolve();
   }catch(Exception e){call.reject("Impossibile avviare la lettura.",e);}
  });
 }
 @PluginMethod public void stop(PluginCall call){
  getActivity().runOnUiThread(()->{BookVoiceService.stopCurrent();call.resolve();});
 }
 @Override protected void handleOnPause(){BookVoiceService.stopUnlessBackground();}
 @Override protected void handleOnDestroy(){BookVoiceService.stopUnlessBackground();if(BookVoiceService.listener==this)BookVoiceService.listener=null;}
}
