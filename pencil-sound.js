// One small pencil recording synthesized locally from filtered noise.
const pencilSound=(()=>{
  let ac,buffer,voice,timer;
  function stop(){
    clearTimeout(timer);
    if(!voice)return;
    const t=ac.currentTime;
    voice.gain.gain.cancelScheduledValues(t);
    voice.gain.gain.setTargetAtTime(0,t,.008);
    voice.source.stop(t+.05);
    voice=null;
  }
  function stroke(speed=.35,writing=false){
    try{
      if(!ac){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ac=new Audio();
        buffer=ac.createBuffer(1,Math.ceil(ac.sampleRate*.3),ac.sampleRate);
        const samples=buffer.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(.5+.5*Math.sin(i*.025)**2);
      }
      if(ac.state==='suspended')ac.resume().catch(()=>{});
      if(!voice){
        const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
        source.buffer=buffer;source.loop=true;filter.type='bandpass';gain.gain.value=0;
        source.connect(filter).connect(gain).connect(ac.destination);
        source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};source.start();
        voice={source,filter,gain};
      }
      const t=ac.currentTime,s=Math.min(1,speed);
      voice.filter.frequency.setTargetAtTime((writing?2600:1250)+s*1250,t,.014);
      voice.source.playbackRate.setTargetAtTime(.75+s*.7,t,.018);
      const gain=voice.gain.gain;
      gain.cancelScheduledValues(t);gain.setTargetAtTime((writing?.083:.12)+s*.1,t,.006);
      gain.setTargetAtTime(0,t+(writing?.032:.048),.015);
      clearTimeout(timer);timer=setTimeout(stop,140);
    }catch{}
  }
  window.addEventListener('blur',stop);
  document.querySelector('#task-input').addEventListener('input',()=>stroke(.4,true));
  return {stroke,stop};
})();
