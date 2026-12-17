import {RATE,TAIL,defaults,db,makeGraph,offlineEQ,wavParts} from './dsp.js';
import {removeFrames,joinFrames} from './take-edit.js';
import {cleanName,cleanSnapshot,PRESET_LIMIT,readPresets,sameName,writePresets} from './presets.js';
const $=id=>document.getElementById(id);
const I={
 wave:'<path d="M3 12v1m4-4v7m5-12v16m5-12v8m4-5v2"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',play:'<path d="m8 5 12 7-12 7z" fill="currentColor"/>',pause:'<path d="M9 5v14m6-14v14" stroke-width="2.5"/>',open:'<path d="M3 18V6a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v2M3 18l3-8h15l-3 8z"/>',save:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',eq:'<path d="M3 18h18M3 15c5 0 5-8 9-8s5 4 9 1"/>',comp:'<path d="M4 4v16h16M6 17l7-8 6-3"/>',space:'<path d="M5 12h.01M9 8a6 6 0 0 1 0 8m4-12a11 11 0 0 1 0 16"/>',master:'<path d="M4 17h16M7 12h10M10 7h4M12 3v4"/>',reset:'<path d="M4 11a8 8 0 1 1 2.5 6M4 5v6h6"/>'
};
I.music='<path d="M9 17V5l11-2v12M9 17c0 1.4-1.4 2.5-3 2.5S3 18.4 3 17s1.4-2.5 3-2.5S9 15.6 9 17zm11-2c0 1.4-1.4 2.5-3 2.5s-3-1.1-3-2.5 1.4-2.5 3-2.5 3 1.1 3 2.5zM9 8l11-2"/>';
I.append='<path d="M4 7h9v7H4zM18 9v8m-4-4h8"/>';I.trim='<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12m0-16L8 16"/>';I.trash='<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>';
I.presets='<path d="M5 4h14v16l-7-4-7 4zM9 8h6m-6 3h6"/>';I.rename='<path d="m5 16-1 4 4-1L20 7l-3-3zm9-9 3 3"/>';
I.remove='<path d="m6 6 12 12m0-12L6 18"/>';
const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const text={en:{name:'Vocal Room',offline:'OFFLINE STUDIO',track:'TRACK 01',take:'Vocal take',empty:'Record a take or open an audio file',mic:'MIC INPUT',record:'Record',stop:'Stop',play:'Play',pause:'Pause',seek:'Playback position',open:'Open audio',save:'Save WAV',listen:'LISTEN',dry:'Dry',fx:'Effects',master:'Master',eq:'EQ',comp:'Comp',space:'Space',eqTitle:'Shape your voice',compTitle:'Smooth the dynamics',spaceTitle:'Add space',masterTitle:'Finish the take',eqInfo:'Low cut at 68 Hz. Shape the low end, body and air before compression.',compInfo:'Higher settings soften peaks and bring up quieter parts. Zero leaves the dynamics alone.',spaceInfo:'Short room reflections and a filtered echo. Changes are heard during Effects playback.',masterInfo:'Effects → tone → target loudness → true-peak limiter. Compare Effects and Master.',low:'Warmth',body:'Body',air:'Air',compAmount:'Compression',room:'Room reverb',delay:'Echo',time:'Echo time',tone:'Bright / dark',target:'Loudness target',ceiling:'Peak ceiling',reset:'Reset these controls',guide:'About this trial',about:'Record dry, then listen back with effects. You won’t hear yourself through the app while recording.\n\nOne take at a time, up to 3 minutes. Recordings stay in this screen until you export a WAV. Closing the app or replacing a take discards it.\n\nPitch correction and instruments are not in this trial.',notices:'Open-source notices',close:'Close',cancel:'Cancel',replace:'Replace this take?',replaceInfo:'This take and its tweaks will be removed from the session. Any WAV exports stay in Downloads.',replaceAction:'Replace take',startInfo:'Play the take to hear the controls.',starting:'Opening the microphone…',recording:'Recording dry. No mic monitoring.',stopping:'Finishing recording…',loading:'Opening audio…',loaded:'Take ready. Play to hear your effects.',permission:'Microphone couldn’t open. Check app permissions and the system microphone switch, then retry.',notSecure:'Recording needs the Android app or a secure browser page.',unsupported:'This WebView does not support the recording engine. Update Android System WebView and try again.',short:'No usable audio was captured. Try again.',tooLong:'Choose a file up to 3 minutes and 64 MB.',badFile:'Could not open this audio file. Try WAV, MP3 or M4A.',rendering:'Preparing the mastered preview…',renderError:'Mastering couldn’t finish. Try a shorter take or restart the app.',ready:'Master is ready. Switch Effects / Master to compare.',saving:'Saving WAV…',saved:'WAV saved in Downloads.',download:'WAV download started.',saveError:'WAV was not saved. Check space and try again.',audFX:'Effects selected for listening.',audDry:'Dry take selected for listening.',timeUnit:'ms',silent:'Too quiet to measure',meterHint:'peak',stage:'STAGE',inputStopped:'Mic disconnected. Kept the audio recorded so far.'},ar:{name:'غرفة الصوت',offline:'استوديو من غير نت',track:'المسار ٠١',take:'التسجيل',empty:'سجّل صوتك أو افتح ملف صوت',mic:'مستوى الميكروفون',record:'سجّل',stop:'وقّف',play:'شغّل',pause:'إيقاف مؤقت',seek:'مكان التشغيل',open:'افتح صوت',save:'احفظ WAV',listen:'اسمع',dry:'الأصلي',fx:'مؤثرات',master:'ماستر',eq:'إيكوالايزر',comp:'ضغط',space:'صدى',eqTitle:'ظبّط نبرة الصوت',compTitle:'ظبّط فرق العلو',spaceTitle:'ضيف مساحة للصوت',masterTitle:'اللمسة الأخيرة',eqInfo:'قصّ الترددات تحت ٦٨ هرتز. ظبّط وطيّ الصوت وجسمه وحدّته قبل الضغط.',compInfo:'كل ما تزوّد الضغط، الأجزاء العالية تهدى والواطية تبان أكتر. على الصفر مفيش ضغط.',spaceInfo:'ريفيرب غرفة قصيرة وإيكو خفيف. اسمع الفرق وانت مشغّل المؤثرات.',masterInfo:'المؤثرات ← النبرة ← العلو المطلوب ← ليميتر. قارن بين المؤثرات والماستر.',low:'دفا الصوت',body:'جسم الصوت',air:'اللمعة',compAmount:'الضغط',room:'ريفيرب الغرفة',delay:'الإيكو',time:'زمن الإيكو',tone:'حدة النبرة',target:'علو الصوت المطلوب',ceiling:'سقف الذروة',reset:'رجّع إعدادات التبويب',guide:'عن النسخة التجريبية',about:'سجّل صوتك صافي وبعدين اسمعه بالمؤثرات. وانت بتسجّل مش هتسمع صوت الميكروفون من البرنامج.\n\nتسجيل واحد لحد ٣ دقايق. التسجيل موجود في الشاشة دي لحد ما تحفظ ملف WAV. لو قفلت التطبيق أو استبدلت التسجيل، التسجيل الحالي هيروح.\n\nتصحيح الطبقة وآلات العزف مش موجودين في النسخة التجريبية دي.',notices:'تراخيص المكونات المفتوحة',close:'اقفل',cancel:'إلغاء',replace:'تستبدل التسجيل؟',replaceInfo:'التسجيل وإعداداته هيتشالوا من الجلسة. ملفات WAV اللي حفظتها هتفضل في التنزيلات.',replaceAction:'استبدل التسجيل',startInfo:'شغّل التسجيل عشان تسمع التغيير.',starting:'بفتح الميكروفون…',recording:'بسجّل صوتك صافي. الميكروفون مش بيتسمع من السماعة.',stopping:'بقفل التسجيل…',loading:'بفتح الملف…',loaded:'التسجيل جاهز. شغّله واسمع المؤثرات.',permission:'الميكروفون مفتحش. اتأكد من إذن الميكروفون للتطبيق ومن زر الميكروفون في إعدادات الموبايل وجرب تاني.',notSecure:'التسجيل محتاج تطبيق أندرويد أو صفحة آمنة.',unsupported:'عارض الويب مش بيدعم التسجيل. حدّث Android System WebView وجرب تاني.',short:'مفيش صوت كفاية اتسجّل. جرب تاني.',tooLong:'اختار ملف لحد ٣ دقايق وحجمه لحد ٦٤ ميجابايت.',badFile:'مقدرتش أفتح الملف ده. جرّب WAV أو MP3 أو M4A.',rendering:'بجهّز معاينة الماستر…',renderError:'الماستر مخلصش. جرب تسجيل أقصر أو افتح التطبيق تاني.',ready:'الماستر جاهز. بدّل بين مؤثرات وماستر واسمع الفرق.',saving:'بحفظ ملف WAV…',saved:'ملف WAV اتحفظ في التنزيلات.',download:'تنزيل WAV بدأ.',saveError:'ملف WAV متحفظش. اتأكد من المساحة وجرب تاني.',audFX:'هتسمع التسجيل بالمؤثرات.',audDry:'هتسمع التسجيل الأصلي.',timeUnit:'مللي ثانية',silent:'الصوت أوطى من القياس',meterHint:'الذروة',stage:'المرحلة',inputStopped:'الميكروفون اتفصل. احتفظت بالجزء اللي اتسجل.'}};
Object.assign(text.en,{backing:'Backing track',backingEmpty:'Load music to sing over',backingLoad:'Choose a backing track',backingChange:'Change backing track',backingPlay:'Play backing by itself',backingPause:'Stop backing preview',backingRemove:'Remove backing track',backingLevel:'Music level',vocalLoudness:'Voice',mixLoudness:'Mix',backingLoaded:'Backing ready. Put on headphones, then tap Record.',backingRemoved:'Backing track removed.',backingRecording:'Backing is playing. Your microphone stays dry and muted in your headphones.',mixedReady:'Take ready. Play or save your vocal and backing together.',saveMix:'Save mix',masterMixInfo:'Master the voice, then mix with the backing and limit the final peaks. The loudness target is for the voice.',fileHelp:'Use headphones with backing tracks. Wired headphones are best if Bluetooth makes your singing sound late. Only the stretch of music you recorded over is exported.'});
Object.assign(text.ar,{backing:'ملف العزف',backingEmpty:'افتح موسيقى عشان تغنّي عليها',backingLoad:'اختار ملف العزف',backingChange:'غيّر ملف العزف',backingPlay:'شغّل العزف لوحده',backingPause:'وقّف معاينة العزف',backingRemove:'شيل ملف العزف',backingLevel:'علو العزف',vocalLoudness:'الصوت',mixLoudness:'الميكس',backingLoaded:'العزف جاهز. وصّل الهيدفون وبعدين دوس سجّل.',backingRemoved:'ملف العزف اتشال.',backingRecording:'العزف شغّال في الهيدفون. صوت الميكروفون بيتسجّل صافي ومش بيتسمع منها.',mixedReady:'التسجيل جاهز. شغّله أو احفظ صوتك والعزف مع بعض.',saveMix:'احفظ الميكس',masterMixInfo:'الماستر للصوت، وبعده الخلط مع العزف وتحديد أعلى ذروة. علو الماستر المطلوب يخص صوتك.',fileHelp:'مع العزف استخدم هيدفون. لو البلوتوث خلّى صوتك متأخر، جرّب هيدفون بسلك. الملف النهائي فيه جزء الموسيقى اللي سجّلت عليه.'});
Object.assign(text.en,{append:'Continue',continuingTitle:'Continuing take',newTake:'New take',trim:'Cut a section',deleteTake:'Delete take',undo:'Undo cut',deleteTitle:'Delete the take?',deleteInfo:'This removes the recorded voice. Your backing track and any saved WAV files stay.',deleteAction:'Delete take',deleted:'Take deleted.',appendRecording:'Continuing your vocal take.',appendWithBacking:'Continuing your take and backing track from the end.',appendEnd:'The backing has ended. Continuing the vocal only.',appendDone:'Added the new recording to the end of your take.',takeLimit:'The take is already at the 3-minute limit.',trimTitle:'Cut a section',trimGuide:'Choose the start and end, then listen before deleting. The cut closes the gap.',trimGuideBacking:'This removes only the voice in the selected range. The backing and timing stay in place.',trimStart:'Start (s)',trimEnd:'End (s)',trimPreview:'Hear part',trimStop:'Stop',trimCut:'Delete part',trimErase:'Remove voice',trimmed:'Selected part removed.',undone:'Cut undone.',trimTooLarge:'To remove the whole take, use Delete take.',selection:'Selected'});
Object.assign(text.ar,{append:'كمّل التسجيل',continuingTitle:'بكمّل التسجيل',newTake:'سجّل جديد',trim:'قص جزء',deleteTake:'امسح التسجيل',undo:'تراجع عن القص',deleteTitle:'تمسح التسجيل كله؟',deleteInfo:'صوتك المسجّل هيتمسح. ملف العزف وأي WAV اتحفظوا هيفضلوا زي ما هما.',deleteAction:'امسح التسجيل',deleted:'التسجيل اتمسح.',appendRecording:'بكمّل فوق التسجيل القديم من عند آخره.',appendWithBacking:'بكمّل من عند آخر التسجيل، والعزف مكمل من نفس المكان.',appendEnd:'العزف خلص. هنكمّل تسجيل الصوت لوحده.',appendDone:'التسجيل الجديد اتضاف لآخر التسجيل القديم.',takeLimit:'التسجيل وصل لحد ٣ دقايق.',trimTitle:'قص جزء من التسجيل',trimGuide:'حدّد البداية والنهاية واسمع الجزء. بعد حذفه، اللي قبله واللي بعده هيتوصلوا.',trimGuideBacking:'الجزء اللي اخترته هيتشال من صوتك بس. العزف هيفضل في مكانه عشان باقي التسجيل يفضل متزامن.',trimStart:'البداية (ث)',trimEnd:'النهاية (ث)',trimPreview:'اسمع الجزء',trimStop:'وقّف',trimCut:'احذف الجزء',trimErase:'امسح الصوت',trimmed:'الجزء اللي اخترته اتمسح.',undone:'رجّعت الجزء اللي اتقص.',trimTooLarge:'لو عايز تمسح التسجيل كله، دوس «امسح التسجيل».',selection:'مدة الجزء'});
Object.assign(text.en,{presets:'Presets',presetSummary:'Save the effects, master and backing level. Presets stay on this device and don’t include audio.',presetEmpty:'No saved presets yet.',presetSaveCurrent:'Save current',presetName:'Preset name',presetSave:'Save',presetRename:'Rename preset',presetDelete:'Delete preset',presetLoad:'Load preset',presetBlank:'Enter a name.',presetDuplicate:'That preset name is already used.',presetFull:'60 presets saved. Delete one before adding another.',presetReadError:'Saved presets couldn’t be read on this device.',presetWriteError:'The change couldn’t be saved on this device.',presetSaved:'Preset saved on this device.',presetLoaded:'Preset loaded. Play to hear the settings.',presetRenamed:'Preset renamed.',presetDeleted:'Preset deleted. Current sound settings are unchanged.',presetDeleteGuide:'Deleting this preset won’t change the current sound or any recordings.'});
Object.assign(text.ar,{presets:'البريستس',presetSummary:'احفظ المؤثرات والماستر وعلو العزف. البريستس بتتحفظ على الموبايل ده من غير ملفات الصوت.',presetEmpty:'مفيش بريستس محفوظة لسه.',presetSaveCurrent:'احفظ الإعدادات',presetName:'اسم البريست',presetSave:'احفظ',presetRename:'غيّر اسم البريست',presetDelete:'امسح البريست',presetLoad:'حمّل البريست',presetBlank:'اكتب اسم للبريست.',presetDuplicate:'الاسم ده مستخدم قبل كده.',presetFull:'عندك ٦٠ بريست محفوظ. امسح واحد قبل ما تضيف غيره.',presetReadError:'مقدرتش أفتح البريستس المحفوظة على الجهاز ده.',presetWriteError:'مقدرتش أحفظ التغيير على الجهاز ده.',presetSaved:'البريست اتحفظ على الموبايل.',presetLoaded:'البريست اتحمّل. شغّل التسجيل عشان تسمع الإعدادات.',presetRenamed:'اسم البريست اتغيّر.',presetDeleted:'البريست اتمسح. إعدادات الصوت الحالية زي ما هي.',presetDeleteGuide:'مسح البريست مش هيغيّر الصوت الحالي أو أي تسجيل.'});
const schema={eq:[['low',-8,8,.5,'dB'],['body',-8,8,.5,'dB'],['air',-8,8,.5,'dB']],comp:[['comp',0,100,1,'%','compAmount']],space:[['room',0,75,1,'%'],['delay',0,75,1,'%'],['time',100,500,10,'ms']],master:[['tone',-5,5,.5,'dB'],['target',-23,-12,1,'LUFS'],['ceiling',-3,-1,.1,'dBTP']]};
let language='ar';try{language=localStorage.getItem('vocal-language')==='en'?'en':'ar';}catch{}
let p={...defaults}, tab='eq', mode='fx', take=null, bins=null, context=null, play=null, graph=null, position=0, playingAt=0;
let state='idle', mic=null, micNode=null, micAnalyser=null,micMute=null, micSource=null,micStarted=0,micCount=0,micBlocks=[],micFlush=null, captureLoaded=false,AutoStop=0;
let rendered=null, revision=0, job=null, scheduled=0, worker=null, statusKey='',statusError=false, pendingDialog=null;
const MAX=180, N=300;
let appendFrom=null, recordingLimit=MAX*RATE, continuing=false, trimUndo=null, trimStart=0,trimEnd=0,trimNode=null,trimGain=null;
let backing=null, backingName='', backingLevel=.44, backPlay=null, playBus=null;
function backingButtons(){
  const ready=!!backing, idle=state==='idle', aud=backPlay?.kind==='solo';
  document.body.classList.toggle('has-backing',ready);
  $('backing-name').textContent=ready?backingName:tr('backingEmpty');
  $('backing-name').title=ready?backingName:'';
  $('backing-choose').disabled=!idle;toolButton('backing-choose',ready?'backingChange':'backingLoad','open');
  $('backing-play').hidden=!ready;$('backing-play').disabled=!idle;toolButton('backing-play',aud?'backingPause':'backingPlay',aud?'pause':'play');
  $('backing-remove').hidden=!ready;$('backing-remove').disabled=!idle;toolButton('backing-remove','backingRemove','remove');
  $('backing-level').hidden=!ready;$('backing-volume').disabled=state==='exporting';
  $('backing-value').textContent=`${Math.round(backingLevel*100)}%`;$('backing-volume').style.setProperty('--back-fill',`${Math.round(backingLevel*100)}%`);
}
function stopBacking(){
  if(!backPlay)return;const old=backPlay;backPlay=null;old.node.onended=null;
  try{old.node.stop();}catch{}old.node.disconnect();old.fader.disconnect();
}
function playBacking(c,kind,time,offset=0,limit=Infinity,destination=c.destination){
  if(!backing||offset>=backing.duration||!(limit>0))return;
  stopBacking();
  const node=c.createBufferSource(),fader=c.createGain();node.buffer=backing;fader.gain.value=backingLevel;
  node.connect(fader).connect(destination);
  const running={node,fader,kind};backPlay=running;
  node.onended=()=>{if(backPlay===running){stopBacking();buttons();}};
  if(Number.isFinite(limit)) node.start(time,offset,Math.min(backing.duration-offset,limit));
  else node.start(time,offset);
}
$('backing-volume').oninput=()=>{
  backingLevel=Number($('backing-volume').value)/100;
  $('backing-value').textContent=`${Math.round(backingLevel*100)}%`;$('backing-volume').style.setProperty('--back-fill',`${Math.round(backingLevel*100)}%`);
  if(backPlay)backPlay.fader.gain.setTargetAtTime(backingLevel,context.currentTime,.024);
  changed();
};
$('backing-play').onclick=async()=>{
  if(state!=='idle'||!backing)return;
  if(backPlay?.kind==='solo'){stopBacking();buttons();return;}
  try{const c=await audio();if(!backing||state!=='idle')return;stop();playBacking(c,'solo',c.currentTime);buttons();}catch(e){console.warn('backing preview',e);status('badFile',true);}
};
$('backing-choose').onclick=()=>$('backing-picker').click();
$('backing-remove').onclick=()=>{if(state!=='idle')return;stop();backing=null;backingName='';position=0;changed();buildControls();buttons();status('backingRemoved');};
$('backing-picker').onchange=async()=>{
  const f=$('backing-picker').files[0];$('backing-picker').value='';if(!f||state!=='idle')return;
  if(f.size>64*1024*1024){status('tooLong',true);return;}
  stop();state='loading';buttons();status('loading');
  try{
    const c=await audio(),b=await c.decodeAudioData(await f.arrayBuffer());
    if(b.duration>MAX+.01){status('tooLong',true);return;}
    if(b.duration<.15){status('short',true);return;}
    if(b.numberOfChannels>2){status('badFile',true);return;}
    backing=b;backingName=f.name;position=0;changed();buildControls();status('backingLoaded');
  }catch(e){console.warn('backing import',e);status('badFile',true);}finally{state='idle';buttons();}
};
let micStage='idle',micResult='idle';
function micDiagnostic(){
  const native=globalThis.AndroidMic;
  let os='browser',cb='browser',declared='browser';
  if(native)try{os=native.osGranted()?'granted':'denied';cb=String(native.callback());declared=String(native.declaredPermissions());}catch{declared='unavailable';}
  const line=`${location.origin} · secure:${window.isSecureContext===true} · Android:${os} · WebView:${cb} · getUserMedia:${micResult}${micStage!=='idle'&&micStage!=='getUserMedia'?` · step:${micStage}`:''} · declared:${declared}`;
  const dest=$('mic-diagnostic');if(dest.textContent!==line)dest.textContent=line;
}
setInterval(micDiagnostic,450);
const tr=key=>text[language][key]??key;
const nice=n=>Number(n).toLocaleString('en',{maximumFractionDigits:1,useGrouping:false});
const clock=s=>{const ts=Math.round(s*10);return `${String(Math.floor(ts/600)).padStart(2,'0')}:${((ts%600)/10).toFixed(1).padStart(4,'0')}`;};
const quiet=(n)=>Math.max(0,Math.min(1,(n+60)/60));
const label=(id,s)=>{ $(id).title=tr(s);$(id).setAttribute('aria-label',tr(s)); };
function status(s,error=false){ statusKey=s;statusError=error;$('status').textContent=s?tr(s):'';$('status').dataset.error=String(error); }
function toolButton(id,tag,svg){ label(id,tag);$(id).innerHTML=icon(svg); }
function refresh(){
  document.documentElement.lang=language;document.documentElement.dir=language==='ar'?'rtl':'ltr';document.title=tr('name');
  document.querySelectorAll('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));
  $('backing-icon').innerHTML=icon('music');
  $('presets-open').innerHTML=icon('presets')+`<span>${tr('presets')}</span>`;label('presets-open','presets');
  if($('trim-dialog').open)refreshTrim();
  $('logo').innerHTML=icon('wave'); $('language').textContent=language==='ar'?'EN':'العربية'; $('language').setAttribute('aria-label',language==='ar'?'English':'العربية');
  toolButton('guide','guide','help');toolButton('choose','open','open');toolButton('reset','reset','reset');label('seek','seek');
  $('notices').textContent=NOTICES; status(statusKey,statusError);
  buildControls(); buttons();
}
function buildControls(){
  $('tabs').setAttribute('aria-label',tr('stage'));
  for(const b of $('tabs').children) {let k=b.dataset.tab;b.innerHTML=icon(k)+`<span>${tr(k)}</span>`;b.setAttribute('aria-pressed',String(k===tab));}
  $('edit-title').textContent=tr(tab+'Title');$('step').textContent=tr('stage')+' '+String(Object.keys(schema).indexOf(tab)+1).padStart(2,'0');$('detail').textContent=tr(tab==='master'&&backing?'masterMixInfo':tab+'Info');
  $('controls').replaceChildren();
  for(const entry of schema[tab]){
    const [k,min,max,step,unit,key=k]=entry,id='knob-'+k;
    const row=document.createElement('div');row.className='control';
    row.innerHTML=`<label for="${id}">${tr(key)}</label><output for="${id}"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}">`;
    const slider=row.querySelector('input'),output=row.querySelector('output');slider.value=p[k];
    const update=()=>{const val=Number(slider.value);slider.style.setProperty('--fill',`${(val-min)*100/(max-min)}%`);output.textContent=`${val>0&&['low','body','air','tone'].includes(k)?'+':''}${nice(val)} ${unit==='ms'&&language==='ar'?tr('timeUnit'):unit}`;slider.setAttribute('aria-valuetext',output.textContent);};
    update();slider.addEventListener('input',()=>{p[k]=Number(slider.value);update();changed();});$('controls').append(row);
  }
  stats();
}
function stats(){
  const el=$('stats'); el.hidden=tab!=='master'||!rendered||rendered.rev!==revision;
  if(!el.hidden){
    const loud=n=>n===null?tr('silent'):`${nice(n)} LUFS`;
    const value=v=>{const n=document.createElement('bdi');n.textContent=v;return n;};
    el.dir=language==='ar'?'rtl':'ltr';el.style.textAlign='start';el.replaceChildren();
    if(backing&&backingLevel>0)el.append(tr('vocalLoudness')+' ',value(loud(rendered.vocalMeasured)),' · '+tr('mixLoudness')+' ');
    el.append(value(loud(rendered.measured)));
    if(Number.isFinite(rendered.peak))el.append(' · ',value(`${nice(rendered.peak)} dBTP`));
  }
}
function buttons(){
  const locked=!['idle','recording'].includes(state);document.body.classList.toggle('is-recording',state==='recording');
  $('record').disabled=locked;$('record').lastElementChild.textContent=tr(state==='recording'?'stop':take?'newTake':'record');
  $('take-title').textContent=tr(state==='recording'&&continuing?'continuingTitle':'take');
  $('play').disabled=state!=='idle'||!take;toolButton('play',play?'pause':'play',play?'pause':'play');
  $('choose').disabled=state!=='idle';$('export').disabled=state!=='idle'||!take;
  const saveKey=backing?'saveMix':'save';$('export').innerHTML=icon('save')+`<span>${tr(saveKey)}</span>`;label('export',saveKey);
  $('wave-hint').hidden=!!take||state==='recording';$('seek').disabled=state!=='idle'||!take;
  for(const b of $('modes').children){b.setAttribute('aria-pressed',String(mode===b.dataset.mode));b.disabled=state!=='idle'||!take;}
  for(const s of $('controls').querySelectorAll('input'))s.disabled=state==='exporting';
  backingButtons();
  $('take-actions').hidden=!take;
  for(const [id,key,pic] of [['append-take','append','append'],['trim-take','trim','trim'],['delete-take','deleteTake','trash'],['undo-trim','undo','reset']]){
    $(id).disabled=state!=='idle';$(id).innerHTML=icon(pic)+(id==='undo-trim'?'':`<span>${tr(key)}</span>`);label(id,key);
  }
  $('undo-trim').hidden=!trimUndo;
  $('presets-open').disabled=state!=='idle';
}
async function audio(){ if(!context)context=new AudioContext({latencyHint:'interactive',sampleRate:RATE});if(context.state!=='running')await context.resume();return context; }
function makePeaks(buffer){
  const data=buffer.getChannelData(0), out=new Float32Array(N),n=data.length;
  for(let i=0;i<N;i++){const a=Math.floor(i*n/N),end=Math.max(a+1,Math.floor((i+1)*n/N));let m=0;for(let j=a;j<end;j++)m=Math.max(m,Math.abs(data[j]));out[i]=m;}return out;
}
function setTake(buffer,{at=0,keepUndo=false}={}){stop(false);take=buffer;position=buffer?Math.min(at,buffer.duration):0;mode='fx';bins=buffer?makePeaks(buffer):null;if(!keepUndo)trimUndo=null;revision++;rendered=null;buttons();stats();}
function dialog(kind){
  if($('dialog').open)return Promise.resolve(false);
  const info=kind==='guide',deleting=kind==='delete';$('dialog-title').textContent=tr(info?'guide':deleting?'deleteTitle':'replace');$('dialog-text').textContent=info?`${tr('about')}\n\n${tr('fileHelp')}`:tr(deleting?'deleteInfo':'replaceInfo');$('credits').hidden=!info;$('credits').open=false;
  $('cancel').hidden=info;$('cancel').textContent=tr('cancel');$('confirm').textContent=tr(info?'close':deleting?'deleteAction':'replaceAction');
  $('dialog').showModal();return new Promise(resolve=>pendingDialog=resolve);
}
$('dialog').addEventListener('close',()=>{const f=pendingDialog;pendingDialog=null;if(f)f($('dialog').returnValue==='yes');});
$('cancel').onclick=()=>$('dialog').close('no');$('confirm').onclick=()=>$('dialog').close('yes');$('guide').onclick=()=>dialog('guide');
async function startRecord(append=false){
  if(state!=='idle')return;
  if(!navigator.mediaDevices?.getUserMedia){micResult='unavailable';micStage='getUserMedia';micDiagnostic();status('notSecure',true);return;}
  if(take&&!append&&!await dialog('replace'))return;
  appendFrom=append?take:null;const offset=appendFrom?.duration??0;
  recordingLimit=MAX*RATE-(appendFrom?.length??0);
  if(recordingLimit<.15*RATE){status('takeLimit',true);appendFrom=null;return;}
  const backingActive=!!backing&&offset<backing.duration;
  continuing=!!appendFrom;stop();state='starting';buttons();status('starting');micStage='AudioContext';micResult='idle';micDiagnostic();
  try {
    const c=await audio();micStage='AudioWorklet';micDiagnostic();
    if(!c.audioWorklet||!window.AudioWorkletNode)throw new Error('worklet');
    if(!captureLoaded){const u=URL.createObjectURL(new Blob([CAPTURE_WORKLET],{type:'text/javascript'}));try{await c.audioWorklet.addModule(u);captureLoaded=true;}catch{throw new Error('worklet');}finally{URL.revokeObjectURL(u);}}
    micStage='getUserMedia';micResult='requesting';micDiagnostic();
    mic=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,autoGainControl:false,echoCancellation:false,noiseSuppression:false},video:false});
    micResult='ok';micStage='AudioWorkletNode';micDiagnostic();
    const startFrame=backingActive?Math.ceil((c.currentTime+.14)*c.sampleRate):-1;
    micNode=new AudioWorkletNode(c,'dry-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{startFrame}});
    micAnalyser=c.createAnalyser();micAnalyser.fftSize=512;micSource=c.createMediaStreamSource(mic);micMute=c.createGain();micMute.gain.value=0;
    micBlocks=[];micCount=0;micStarted=startFrame<0?c.currentTime:startFrame/c.sampleRate;micNode.port.onmessage=({data})=>{
      if(data===null){finishRecord();return;}
      const left=recordingLimit-micCount;
      if(left>0){const a=data.length>left?data.slice(0,left):data;micBlocks.push(a);micCount+=a.length;}
      if(micCount>=recordingLimit&&state==='recording')stopRecord();
    };
    micSource.connect(micAnalyser).connect(micNode).connect(micMute).connect(c.destination);
    mic.getAudioTracks()[0]?.addEventListener('ended',()=>{if(state==='recording') stopRecord('inputStopped');});
    if(backingActive)playBacking(c,'record',micStarted,offset);
    state='recording';micStage='idle';micDiagnostic();buttons();status(continuing?(backingActive?'appendWithBacking':backing?'appendEnd':'appendRecording'):(backingActive?'backingRecording':'recording'));AutoStop=setTimeout(()=>stopRecord(),(recordingLimit/RATE+1)*1000);
  }catch(e){
    const error=/^[A-Za-z][A-Za-z0-9]*Error$/.test(e?.name)?e.name:'Error';
    if(micStage==='getUserMedia')micResult=error;else micStage+=`:${error}`;
    micDiagnostic();cleanupMic();appendFrom=null;continuing=false;state='idle';buttons();status(e.message==='worklet'?'unsupported':'permission',true);console.warn('capture',e.name,e.message);
  }
}
let micNotice='';
function stopRecord(notice=''){if(state!=='recording')return;if(backPlay?.kind==='record')stopBacking();state='stopping';micNotice=notice;buttons();status('stopping');micNode.port.postMessage('stop');micFlush=setTimeout(finishRecord,550);}
function cleanupMic(){if(backPlay?.kind==='record')stopBacking();clearTimeout(AutoStop);clearTimeout(micFlush);mic?.getTracks().forEach(x=>x.stop());mic=null;for(const n of [micSource,micNode,micAnalyser,micMute])try{n?.disconnect();}catch{} if(micNode)micNode.port.onmessage=null;micNode=micSource=micAnalyser=micMute=null;}
function finishRecord(){
  if(state!=='stopping')return;
  cleanupMic();state='idle';
  const old=appendFrom;appendFrom=null;continuing=false;
  if(micCount<.15*RATE){micBlocks=[];buttons();status('short',true);return;}
  const joined=joinFrames(old?.getChannelData(0),micBlocks,micCount,Math.round(RATE*.006));
  const b=context.createBuffer(1,joined.length,RATE);b.copyToChannel(joined,0);micBlocks=[];
  setTake(b,{at:old?.duration??0});status(micNotice||(old?'appendDone':backing?'mixedReady':'loaded'));micNotice='';
}
$('record').onclick=()=>state==='recording'?stopRecord():startRecord();
$('append-take').onclick=()=>{if(take&&state==='idle')startRecord(true);};
$('delete-take').onclick=async()=>{if(take&&state==='idle'&&await dialog('delete')){setTake(null);status('deleted');}};
$('undo-trim').onclick=()=>{if(trimUndo&&state==='idle'){const before=trimUndo;setTake(before);status('undone');}};
function stopTrimPreview(){
  if(trimNode){const old=trimNode;trimNode=null;old.onended=null;try{old.stop();}catch{}old.disconnect();}
  if(trimGain){trimGain.disconnect();trimGain=null;}
  if(backPlay?.kind==='trim')stopBacking();
}
function paintTrim(){
  const canvas=$('trim-wave'),r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);
  if(r.width===0||!take)return;
  canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);
  const pen=canvas.getContext('2d');pen.setTransform(d,0,0,d,0,0);
  const w=r.width,h=r.height,len=take.duration*1000,left=Math.min(w,trimStart/len*w),right=Math.min(w,trimEnd/len*w);
  pen.fillStyle='#332333';pen.fillRect(left,0,right-left,h);
  pen.strokeStyle='#4b3a51';pen.beginPath();pen.moveTo(0,h/2);pen.lineTo(w,h/2);pen.stroke();
  const count=Math.max(1,Math.floor(w/3.3));
  for(let i=0;i<count;i++){
    const x=(i+.5)*w/count,y=Math.max(1,Math.sqrt(bins[Math.floor(i*N/count)])*h*.42);
    pen.fillStyle=x>=left&&x<=right?'#ffadb8':'#a780df';pen.fillRect(x-.75,h/2-y,1.5,y*2);
  }
  pen.fillStyle='#ffadb8';if(right>left){pen.fillRect(Math.min(left,w-1),0,1.5,h);pen.fillRect(Math.min(right,w-1),0,1.5,h);}
}
function validTrim(){return !!take&&trimEnd-trimStart>=10;}
function refreshTrim(){
  if(!take||!$('trim-dialog').open)return;
  const max=Math.ceil(take.duration*1000);
  for(const [id,ms] of [['start',trimStart],['end',trimEnd]]){
    const slider=$('trim-'+id), field=$('trim-'+id+'-value'), lab=tr(id==='start'?'trimStart':'trimEnd');
    slider.max=max;slider.step=1;slider.value=ms;slider.setAttribute('aria-label',lab);slider.setAttribute('aria-valuetext',(ms/1000).toFixed(2));
    field.max=(max/1000).toFixed(3);field.value=(ms/1000).toFixed(2);field.setAttribute('aria-label',lab);
  }
  $('trim-guide').textContent=tr(backing?'trimGuideBacking':'trimGuide');
  $('trim-span').textContent=`${tr('selection')}: ${clock((trimEnd-trimStart)/1000)}`;
  $('trim-preview').textContent=tr(trimNode?'trimStop':'trimPreview');$('trim-preview').disabled=!validTrim();
  $('trim-commit').textContent=tr(backing?'trimErase':'trimCut');$('trim-commit').disabled=!validTrim();
  paintTrim();
}
function selectTrim(which,value){
  if(!take||!Number.isFinite(value))return;
  stopTrimPreview();const max=Math.ceil(take.duration*1000),ms=Math.round(Math.max(0,Math.min(max,value)));
  if(which==='start'){trimStart=ms;if(trimEnd<trimStart)trimEnd=trimStart;}
  else{trimEnd=ms;if(trimStart>trimEnd)trimStart=trimEnd;}
  refreshTrim();
}
for(const key of ['start','end']){
  $('trim-'+key).oninput=e=>selectTrim(key,Number(e.target.value));
  $('trim-'+key+'-value').onchange=e=>selectTrim(key,Number(e.target.value)*1000);
}
$('trim-take').onclick=()=>{
  if(!take||state!=='idle'||$('trim-dialog').open)return;
  stop();trimStart=0;trimEnd=0;$('trim-dialog').showModal();refreshTrim();
};
$('trim-preview').onclick=async()=>{
  if(trimNode){stopTrimPreview();refreshTrim();return;}
  if(!validTrim())return;
  try{
    const c=await audio();if(!validTrim()||!$('trim-dialog').open||trimNode)return;
    const at=trimStart/1000,span=Math.min(take.duration-at,(trimEnd-trimStart)/1000);
    if(span<=.001)return;
    const time=c.currentTime+.02,node=c.createBufferSource(), gain=c.createGain();trimNode=node;trimGain=gain;
    gain.gain.value=backing?.duration>at ? .72 : 1;node.buffer=take;node.connect(gain).connect(c.destination);
    if(backing)playBacking(c,'trim',time,at,span,gain);
    node.onended=()=>{if(trimNode===node){stopTrimPreview();refreshTrim();}};
    node.start(time,at,span);refreshTrim();
  }catch(e){console.warn('trim preview',e);stopTrimPreview();refreshTrim();}
};
$('trim-commit').onclick=()=>{
  if(!validTrim()||state!=='idle')return;
  const prior=take,a=Math.min(take.length,Math.round(trimStart*RATE/1000)),b=Math.min(take.length,Math.round(trimEnd*RATE/1000));
  if(a===0&&b===take.length){$('trim-span').textContent=tr('trimTooLarge');return;}
  if(b<=a)return;
  const pcm=removeFrames(take.getChannelData(0),a,b,!!backing,Math.round(RATE*.006));
  const edited=context.createBuffer(1,pcm.length,RATE);edited.copyToChannel(pcm,0);
  stopTrimPreview();$('trim-dialog').close();trimUndo=prior;setTake(edited,{at:a/RATE,keepUndo:true});status('trimmed');
};
$('trim-cancel').onclick=()=>$('trim-dialog').close();
$('trim-dialog').addEventListener('close',stopTrimPreview);
new ResizeObserver(paintTrim).observe($('trim-wave'));
$('choose').onclick=()=>$('pick').click();
$('pick').onchange=async()=>{
  const f=$('pick').files[0];$('pick').value='';if(!f||state!=='idle')return;
  if(f.size>64*1024*1024){status('tooLong',true);return;}
  if(take&&!await dialog('replace'))return;
  stop();state='loading';buttons();status('loading');
  try{const c=await audio(),b=await c.decodeAudioData(await f.arrayBuffer()); if(b.duration>MAX+.01){status('tooLong',true);return;}
    if(b.duration<.15){status('short',true);return;}
    // Vocal tracks are mono. Use a balanced stereo downmix for imported takes.
    if(b.numberOfChannels>1){const mono=c.createBuffer(1,b.length,b.sampleRate),d=mono.getChannelData(0),x=b.getChannelData(0),y=b.getChannelData(1);for(let i=0;i<d.length;i++)d[i]=(x[i]+y[i])*.5;setTake(mono);}else setTake(b);
    status('loaded');
  }catch(e){console.warn('open',e);status('badFile',true);}finally{state='idle';buttons();}
};
function current(){return play?position+Math.max(0,context.currentTime-playingAt):position;}
function stop(reset=false){if(backPlay?.kind!=='record')stopBacking();if(play){position=reset?0:Math.min(current(),take?.duration??0);const n=play;play=null;n.onended=null;try{n.stop();}catch{} n.disconnect();}if(graph?.gate){graph.dispose();graph.gate.disconnect();graph=null;}if(playBus){playBus.disconnect();playBus=null;}if(reset)position=0;buttons();}
async function playAt(pos=position,force=false){
  if(!take||state!=='idle')return;
  const c=await audio(), selected=mode, startingTake=take;
  if(selected==='master'&&rendered?.rev!==revision){const b=await master();if(!b||mode!==selected||take!==startingTake)return;}
  if(state!=='idle'||mode!==selected||take!==startingTake)return;
  stop();position=pos>=take.duration?0:pos; const node=c.createBufferSource();play=node;
  node.buffer=selected==='master'?rendered.buffer:take;
  const mixPreview=!!backing&&selected!=='master',startAt=c.currentTime+.018;
  if(mixPreview){playBus=c.createGain();playBus.gain.value=.72;playBus.connect(c.destination);}
  const output=playBus??c.destination;
  if(selected==='fx'){
    const gate=c.createGain();gate.connect(output);graph={...makeGraph(c,node,gate,p),gate};
  }else node.connect(output);
  if(mixPreview)playBacking(c,'mix',startAt,position,take.duration-position,output);
  playingAt=startAt;node.start(startAt,position);
  node.onended=()=>{
    if(play!==node)return;
    if(selected==='fx')setTimeout(()=>{if(play===node)stop(true);},TAIL*1000);
    else stop(true);
  };
  buttons();
}
$('play').onclick=()=>{if(play)stop();else playAt().catch(e=>{console.warn(e);status('renderError',true);});};
$('seek').oninput=()=>{if(!take)return;const at=take.duration*Number($('seek').value)/1000;if(play)playAt(at).catch(console.warn);else position=at;};
$('modes').onclick=async e=>{
  const b=e.target.closest('[data-mode]');if(!b||!take||b.disabled||b.dataset.mode===mode)return;
  const had=!!play,at=Math.min(current(),take.duration-.001);mode=b.dataset.mode;buttons();
  if(mode==='master'){
    const ok=await master();if(!ok||mode!=='master')return;
    if(had&&play)await playAt(Math.min(current(),take.duration-.001));
  }else{status(mode==='dry'?'audDry':'audFX');if(had)await playAt(at);}
};
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;buildControls();buttons();}};
$('reset').onclick=()=>{if(state==='exporting')return;for(const [k] of schema[tab])p[k]=defaults[k];buildControls();changed();};
$('language').onclick=()=>{language=language==='ar'?'en':'ar';try{localStorage.setItem('vocal-language',language);}catch{}refresh();};
let presets=[], presetFormMode='list', presetEditing=null, presetSelected=null, presetStorageError=false;
function renderPresetList(){
  presetFormMode='list';presetEditing=null;
  $('preset-form').hidden=true;$('presets-list').hidden=false;$('presets-buttons').hidden=false;
  $('presets-title').textContent=tr('presets');$('preset-summary').textContent=tr('presetSummary');
  const list=$('presets-list');list.replaceChildren();list.setAttribute('aria-label',tr('presets'));
  $('preset-new').disabled=presetStorageError;
  if(presetStorageError||!presets.length){
    const msg=document.createElement('p');msg.textContent=tr(presetStorageError?'presetReadError':'presetEmpty');list.append(msg);return;
  }
  for(const item of presets){
    const row=document.createElement('div');row.className='preset-row';
    const choose=document.createElement('button');choose.type='button';choose.className='preset-load';choose.dataset.active=String(presetSelected===item.id);
    choose.setAttribute('aria-label',`${tr('presetLoad')}: ${item.name}`);choose.title=item.name;
    const span=document.createElement('span');span.dir='auto';span.textContent=item.name;choose.append(span);choose.insertAdjacentHTML('beforeend',icon('play'));
    choose.onclick=()=>loadPreset(item);
    row.append(choose);
    for(const [mode,key,pic] of [['rename','presetRename','rename'],['delete','presetDelete','trash']]){
      const btn=document.createElement('button');btn.type='button';btn.className='icon-button';btn.title=tr(key);btn.setAttribute('aria-label',`${tr(key)}: ${item.name}`);btn.innerHTML=icon(pic);btn.onclick=()=>showPresetForm(mode,item);row.append(btn);
    }
    list.append(row);
  }
}
function showPresetForm(mode,item=null){
  presetFormMode=mode;presetEditing=item;
  $('presets-list').hidden=true;$('presets-buttons').hidden=true;$('preset-form').hidden=false;$('preset-error').hidden=true;
  const deleting=mode==='delete',field=$('preset-name'),btn=$('preset-save');
  $('presets-title').textContent=tr(deleting?'presetDelete':mode==='rename'?'presetRename':'presetSaveCurrent');
  $('preset-summary').textContent=deleting?`${item.name} · ${tr('presetDeleteGuide')}`:tr('presetSummary');
  $('preset-name-label').hidden=deleting;field.hidden=deleting;field.value=mode==='rename'?item.name:'';
  btn.textContent=tr(deleting?'presetDelete':'presetSave');btn.classList.toggle('preset-delete',deleting);
  if(!deleting){field.focus();if(mode==='rename')field.select();}else $('preset-cancel').focus();
}
function presetIssue(key){const el=$('preset-error');el.textContent=tr(key);el.hidden=false;}
function loadPreset(item){
  const loaded=cleanSnapshot(item,schema,defaults);p=loaded.params;backingLevel=loaded.backingLevel;
  $('backing-volume').value=Math.round(backingLevel*100);
  if(backPlay)backPlay.fader.gain.setTargetAtTime(backingLevel,context.currentTime,.024);
  presetSelected=item.id;$('presets-dialog').close();buildControls();buttons();changed();status('presetLoaded');
}
$('presets-open').onclick=()=>{
  if(state!=='idle'||$('presets-dialog').open)return;
  presetStorageError=false;
  try{presets=readPresets(localStorage,schema,defaults);}catch{presetStorageError=true;presets=[];}
  renderPresetList();$('presets-dialog').showModal();
};
$('preset-close').onclick=()=>$('presets-dialog').close();
$('preset-new').onclick=()=>showPresetForm('new');
$('preset-cancel').onclick=renderPresetList;
$('preset-form').onsubmit=e=>{
  e.preventDefault();
  if(presetFormMode==='list'||presetStorageError||state==='exporting')return;
  const mode=presetFormMode, item=presetEditing, name=cleanName($('preset-name').value);
  if(mode!=='delete'){
    if(!name){presetIssue('presetBlank');return;}
    if(presets.some(other=>other.id!==item?.id&&sameName(other.name,name))){presetIssue('presetDuplicate');return;}
  }
  if(mode==='new'&&presets.length>=PRESET_LIMIT){presetIssue('presetFull');return;}
  const snapshot=mode==='new'?{id:globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random()}`,name,...cleanSnapshot({params:p,backingLevel},schema,defaults)}:null;
  let next;
  if(mode==='new')next=[snapshot,...presets];
  else if(mode==='rename')next=presets.map(other=>other.id===item.id?{...other,name}:other);
  else next=presets.filter(other=>other.id!==item.id);
  try{writePresets(localStorage,next);}catch{presetIssue('presetWriteError');return;}
  presets=next;
  if(snapshot)presetSelected=snapshot.id;
  if(mode==='delete'&&presetSelected===item.id)presetSelected=null;
  renderPresetList();status(mode==='new'?'presetSaved':mode==='rename'?'presetRenamed':'presetDeleted');
  (mode==='delete'?$('preset-close'):$('preset-new')).focus();
};
function changed(){
  revision++;rendered=null;stats();if(graph){graph.set(p);}
  if(take&&mode==='master'){clearTimeout(scheduled);scheduled=setTimeout(async()=>{const had=!!play;const ready=await master();if(ready&&had&&play&&mode==='master')playAt(Math.min(current(),take.duration-.001)).catch(console.warn);},350);}
}
function runWorker(data){
  if(worker)worker.terminate();
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([MASTER_WORKER],{type:'text/javascript'}));const w=new Worker(url);worker=w;URL.revokeObjectURL(url);
    const timer=setTimeout(()=>done(null,new Error('master timeout')),65000);
    const done=(result,error)=>{clearTimeout(timer);w.terminate();if(worker===w)worker=null;error?reject(error):resolve(result);};
    w.onerror=e=>done(null,new Error(e.message));w.onmessage=({data})=>data.error?done(null,new Error(data.error)):done(data);
    w.postMessage(data,[...data.channels,...(data.backing??[])].map(ch=>ch.buffer));
  });
}
async function master(){
  if(!take)return null;if(rendered?.rev===revision)return rendered;
  if(job){await job;if(rendered?.rev===revision)return rendered;return master();}
  const source=take,music=backing,level=backingLevel,settings={...p},rev=revision,start=performance.now();
  if(state!=='exporting')status('rendering');
  job=(async()=>{
    try{
      const mixed=await offlineEQ(source,settings), fxMs=performance.now()-start;
      if(revision!==rev)return null;
      const channels=[mixed.getChannelData(0).slice(),mixed.getChannelData(1).slice()];
      const musicChannels=music&&level>0?Array.from({length:music.numberOfChannels},(_,i)=>music.getChannelData(i).slice(0,source.length)):null;
      const result=await runWorker({channels,fs:RATE,target:settings.target,ceiling:settings.ceiling,backing:musicChannels,backingLevel:level});
      if(revision!==rev)return null;
      const buffer=new AudioBuffer({length:result.channels[0].length,sampleRate:RATE,numberOfChannels:2});
      result.channels.forEach((ch,i)=>buffer.copyToChannel(ch,i));
      rendered={buffer,rev,measured:result.measured,vocalMeasured:result.vocalMeasured,peak:result.peak,fxMs,masterMs:result.ms};
      console.info('vocal render',JSON.stringify({seconds:source.duration,fxMs,masterMs:result.ms,measured:result.measured,peak:result.peak}));
      stats();if(state!=='exporting'&&mode==='master')status('ready');return rendered;
    }catch(e){console.warn('master',e);if(revision===rev)status('renderError',true);return null;}
  })();
  try{return await job;}finally{job=null;}
}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
$('export').onclick=async()=>{
  if(!take||state!=='idle')return;state='exporting';buttons();status('saving');
  const bridge=globalThis.AndroidSave;
  try{
    const data=await master();if(!data)throw new Error('no master');
    const name=(backing?'vocal-room-mix-':'vocal-room-')+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.wav';
    if(bridge?.begin){const ok=x=>{if(x!=='OK')throw new Error(x);};ok(bridge.begin(name,'audio/wav'));
      let i=0;for(const part of wavParts(data.buffer)){ok(bridge.chunk(base64(part)));if(++i%12===0)await new Promise(r=>setTimeout(r,0));}ok(bridge.end());status('saved');
    } else {const url=URL.createObjectURL(new Blob([...wavParts(data.buffer)],{type:'audio/wav'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);status('download');}
  }catch(e){console.warn('export',e);try{bridge?.abort();}catch{}status('saveError',true);}
  finally{state='idle';buttons();}
};
const canvas=$('wave'), pen=canvas.getContext('2d'), buf=new Float32Array(512);
let size=[0,0], lastPaint=0, level=0, dirty=true, seen=-1;
new ResizeObserver(()=>{const d=Math.min(devicePixelRatio||1,2),box=canvas.getBoundingClientRect();size=[box.width,box.height];canvas.width=Math.round(box.width*d);canvas.height=Math.round(box.height*d);pen.setTransform(d,0,0,d,0,0);dirty=true;}).observe(canvas);
function draw(now){
  requestAnimationFrame(draw);if(now-lastPaint<32)return;lastPaint=now;
  const rec=state==='recording', dur=rec?Math.min(MAX,Math.max(0,context.currentTime-micStarted)):Math.min(current(),take?.duration??0);
  const display=rec?(appendFrom?.duration??0)+dur:play?dur:position||take?.duration||0;
  if(seen!==clock(display)){$('duration').textContent=clock(display);seen=clock(display);}
  const frac=take?Math.min(1,dur/take.duration):0;if(take&&document.activeElement!==$('seek'))$('seek').value=Math.round(frac*1000);
  if(micAnalyser&&rec){micAnalyser.getFloatTimeDomainData(buf);let peak=0;for(const x of buf)peak=Math.max(peak,Math.abs(x));level=Math.max(quiet(20*Math.log10(peak)),level*.80);}else level=0;
  $('meter').style.setProperty('--level',`${100*level}%`);
  if(!dirty&&!play&&!rec&&frac===draw.last&&bins===draw.bins)return;dirty=false;draw.last=frac;draw.bins=bins;
  const [w,h]=size;if(!w||!h)return;pen.clearRect(0,0,w,h);
  pen.strokeStyle='#302638';pen.lineWidth=1;pen.beginPath();for(let x=0;x<w;x+=18){pen.moveTo(x+.5,0);pen.lineTo(x+.5,h);}for(let y=h/2%18;y<h;y+=18){pen.moveTo(0,y+.5);pen.lineTo(w,y+.5);}pen.stroke();
  if(rec){pen.strokeStyle='#ff9db0';pen.lineWidth=1.55;pen.beginPath();for(let i=0;i<buf.length;i++){const x=i*w/(buf.length-1),y=h/2-buf[i]*h*.46;i?pen.lineTo(x,y):pen.moveTo(x,y);}pen.stroke();}
  else if(bins){const count=Math.floor(w/3.3),gap=w/count;for(let i=0;i<count;i++){const x=(i+.5)*gap,v=bins[Math.floor(i*N/count)];const y=Math.max(.7,Math.sqrt(v)*h*.46);pen.fillStyle=x/w<=frac?'#eedcff':'#9b72d0';pen.fillRect(x-.8,h/2-y,1.6,y*2);}if(frac>0){pen.fillStyle='#f0ddff';pen.fillRect(Math.min(w-1,w*frac),0,1,h);}}
  else {pen.strokeStyle='#665374';pen.beginPath();pen.moveTo(0,h/2+.5);pen.lineTo(w*.16,h/2+.5);pen.moveTo(w*.84,h/2+.5);pen.lineTo(w,h/2+.5);pen.stroke();}
}
window.addEventListener('pagehide',()=>{if(state==='recording'||state==='stopping')cleanupMic();else stopBacking();});
// Stop capture after switching apps. Keep what's already recorded when returning.
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='recording')stopRecord();else if(backPlay?.kind==='solo')stopBacking();}});
window.vocalRoomCloseDialog=()=>{if($('presets-dialog').open){if(presetFormMode!=='list')renderPresetList();else $('presets-dialog').close();return true;}if($('trim-dialog').open){stopTrimPreview();$('trim-dialog').close();return true;}if($('dialog').open){$('dialog').close('no');return true;}return false;};
refresh();micDiagnostic();requestAnimationFrame(draw);
