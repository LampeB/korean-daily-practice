/* Shared player for Korean exercise prompts: recorded MP3 first, Web Speech fallback.
   No microphone access, analytics, translation or personal data collected. */
(() => {
  let activeAudio=null;
  let activeSpeech=null;
  let playToken=0;
  const show=(status,text)=>{
    if(status && status.isConnected) status.textContent=text;
  };
  function stop(){
    ++playToken;
    if(activeAudio){
      activeAudio.pause();
      activeAudio.removeAttribute('src');
      activeAudio.load?.();
      activeAudio=null;
    }
    const synth=window.speechSynthesis;
    try{synth?.cancel?.()}catch{}
    activeSpeech=null;
  }
  function browserVoice(text,status,token){
    if(token!==playToken)return false;
    const engine=window.speechSynthesis;
    if(!engine || !window.SpeechSynthesisUtterance || typeof engine.speak!=='function'){
      show(status,"La synthèse vocale n'est pas disponible ici. Ouvre le site dans Chrome si le fichier audio ne fonctionne pas.");
      return false;
    }
    try{
      // getVoices() can initially return [] on Android. Empty does NOT prove no TTS.
      const voices=typeof engine.getVoices==='function'?engine.getVoices():[];
      const korean=voices.find(v=>/^ko([-_]|$)/i.test(v.lang.replaceAll('_','-')));
      if(voices.length>0 && !korean){
        show(status,"Ce navigateur n'a aucune voix coréenne. Vérifie ta connexion pour utiliser le MP3, ou installe une voix coréenne dans les paramètres de synthèse vocale Android.");
        return false;
      }
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.lang='ko-KR';
      if(korean)utterance.voice=korean;
      utterance.rate=.85;
      utterance.volume=1;
      utterance.onstart=()=>{if(token===playToken)show(status,'Lecture coréenne en cours (voix de l’appareil)…')};
      utterance.onend=()=>{if(token===playToken)show(status,'Écoute terminée. Tu peux réécouter.')};
      utterance.onerror=event=>{
        if(token!==playToken || event.error==='canceled' || event.error==='interrupted')return;
        show(status,'La lecture a échoué ('+(event.error||'voix non disponible')+'). Essaie Chrome ou vérifie la synthèse vocale coréenne sur Android.');
      };
      activeSpeech=utterance;
      // Preserve direct user activation by speaking without waiting on asynchronous events.
      engine.cancel();
      engine.speak(utterance);
      show(status,'Lecture coréenne demandée à l’appareil…');
      return true;
    }catch(error){
      show(status,'Impossible de lire : '+(error.message||'erreur du navigateur'));
      return false;
    }
  }
  function play(rawText,status){
    const text=String(rawText||'').trim();
    if(!text)return false;
    stop();
    const token=playToken;
    const manifest=window.KoreanAudioManifest||{};
    const clip=Object.prototype.hasOwnProperty.call(manifest,text)?manifest[text]:null;
    if(clip && typeof window.Audio==='function'){
      const player=new Audio('./'+clip.replace(/^\.\//,''));
      activeAudio=player;
      player.preload='auto';
      player.onplaying=()=>{if(token===playToken)show(status,'Lecture coréenne en cours (audio MP3)…')};
      player.onended=()=>{if(token===playToken)show(status,'Écoute terminée. Tu peux réécouter.')};
      let failed=false;
      const fallback=()=>{
        if(failed||token!==playToken)return;
        failed=true;
        activeAudio=null;
        player.pause();
        show(status,'Fichier audio indisponible : essai avec la voix du navigateur…');
        browserVoice(text,status,token);
      };
      player.onerror=fallback;
      try{
        const pending=player.play();
        show(status,'Chargement de l’audio coréen…');
        if(pending?.catch) pending.catch(fallback);
        return true;
      }catch{fallback();return false}
    }
    return browserVoice(text,status,token);
  }
  // Ask the browser to initialize the voice registry for local/offline fallback.
  try{
    window.speechSynthesis?.getVoices?.();
    window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{});
  }catch{}
  window.KoreanAudio={play,stop};
})();