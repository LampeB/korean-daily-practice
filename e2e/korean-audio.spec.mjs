import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

const file=new URL('../seances/audio-player.js',import.meta.url);
const buttons=String.raw`<!doctype html><html lang="fr"><body>
<button id="play" type="button" onclick="window.KoreanAudio.play('물',document.getElementById('status'))">Écouter</button>
<p id="status" role="status"></p><script src="./audio-player.js"></script></body></html>`;

async function init(page, options={}){
  const code=await readFile(file,'utf8');
  await page.route('**/audio-player.js',r=>r.fulfill({body:code,contentType:'application/javascript'}));
  await page.addInitScript({content:'window.__calls=[];'});
  if(options.audio){
    await page.addInitScript({content: `
      window.KoreanAudioManifest={'물':'audio/fake-valid.mp3'};
      window.Audio=class {
        constructor(src){this.src=src}
        play(){window.__calls.push({via:'mp3',src:this.src});queueMicrotask(()=>this.onplaying?.());return Promise.resolve()}
        pause(){}
        removeAttribute(){}
        load(){}
      };
    `});
  }else if(options.fallback){
    await page.addInitScript({content: `
      window.KoreanAudioManifest={'물':'audio/fails.mp3'};
      window.Audio=class {
        play(){return Promise.reject(new Error('media error'))}
        pause(){}
        removeAttribute(){}
        load(){}
      };
    `});
  }
  await page.addInitScript({content: `
    Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
      getVoices:()=>[],
      cancel:()=>{},
      speak:u=>{window.__calls.push({via:'browser',text:u.text,lang:u.lang});u.onstart?.()}
    }});
    Object.defineProperty(window,'SpeechSynthesisUtterance',{
      configurable:true,
      value:class{constructor(text){this.text=text}}
    });
  `});
  await page.goto('/');
  await page.setContent(buttons,{waitUntil:'load'});
}

test('MP3 playback is preferred even when Android reports no Korean voice',async({page})=>{
  await init(page,{audio:true});
  await page.getByRole('button',{name:'Écouter'}).click();
  await expect(page.getByRole('status')).toContainText('audio MP3');
  const calls=await page.evaluate(()=>window.__calls);
  expect(calls).toEqual([{via:'mp3',src:'./audio/fake-valid.mp3'}]);
});

test('if no manifest is available, browser voice list may initially be empty',async({page})=>{
  await init(page);
  await page.getByRole('button',{name:'Écouter'}).click();
  const calls=await page.evaluate(()=>window.__calls);
  expect(calls).toEqual([{via:'browser',text:'물',lang:'ko-KR'}]);
  await expect(page.getByRole('status')).not.toContainText('Aucune voix coréenne détectée');
});

test('failed remote MP3 falls back to browser Korean voice without revealing text',async({page})=>{
  await init(page,{fallback:true});
  await page.getByRole('button',{name:'Écouter'}).click();
  await expect.poll(async()=>page.evaluate(()=>window.__calls.length)).toBe(1);
  const calls=await page.evaluate(()=>window.__calls);
  expect(calls[0]).toMatchObject({via:'browser',lang:'ko-KR'});
});

test('exercise and vocabulary pages use shared audio and keep the options hidden',async()=>{
  for(const name of ['index.html','modele.html']){
    const html=await readFile(new URL('../seances/'+name,import.meta.url),'utf8');
    expect(html).toContain('<script src="./audio-player.js"></script>');
    expect(html).toContain('<script src="./audio-manifest.js"></script>');
    expect(html).toContain('window.KoreanAudio.play(');
    expect(html).not.toContain('speechSynthesis.getVoices().find');
  }
  const html=await readFile(new URL('../seances/vocabulaire.html',import.meta.url),'utf8');
  const review=await readFile(new URL('../seances/vocab-study.js',import.meta.url),'utf8');
  expect(html).toContain('vocab-audio-test');
  expect(review).toContain("window.KoreanAudio?.play(ko,status)");
  expect(html).toContain('<script src="./audio-player.js"></script>');
});
