// helper
const $ = id => document.getElementById(id);
const status = t => $('status').textContent = t;

// ------------------------------
// TTS
// ------------------------------
async function speak(text){
  if (!("speechSynthesis" in window)){
    status("Browser tidak mendukung TTS.");
    return;
  }

  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const idVoice = voices.find(v => /id-ID|indones/i.test(v.lang));

  if (idVoice) u.voice = idVoice;
  u.rate = 1;

  speechSynthesis.cancel();
  speechSynthesis.speak(u);

  status("Membacakan teks...");

  return new Promise(resolve => {
    u.onend = () => {
      status("Selesai dibaca.");
      resolve();
    };
  });
}

// ------------------------------
// Stub: Generator Gambar Lokal
// ------------------------------
async function generateImage(prompt){
  status("Membuat gambar... (stub)");
  
  const w = 512, h = 320;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#07101a";
  ctx.fillRect(0,0,w,h);

  ctx.fillStyle = "#66e7b7";
  ctx.font = "20px sans-serif";

  wrap(ctx, prompt, 20, 40, w-40, 24);

  return new Promise(res=>{
    c.toBlob(b=>{
      const url = URL.createObjectURL(b);
      res(url);
    }, "image/png");
  });
}

function wrap(ctx, text, x, y, maxWidth, lh){
  const words = text.split(" ");
  let line = "";

  for (let i=0;i<words.length;i++){
    const test = line + words[i] + " ";
    if (ctx.measureText(test).width > maxWidth && i>0){
      ctx.fillText(line, x, y);
      line = words[i] + " ";
      y += lh;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, y);
}

// ------------------------------
// Render Video (gambar saja)
// ------------------------------
async function createVideo(images, sec){
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  
  const ctx = canvas.getContext("2d");
  const stream = canvas.captureStream(30);

  const rec = new MediaRecorder(stream, {
    mimeType: "video/webm; codecs=vp9"
  });

  let chunks = [];
  rec.ondataavailable = e => chunks.push(e.data);

  rec.start();

  for (let url of images){
    await draw(ctx, url, canvas.width, canvas.height);
    await sleep(sec * 1000);
  }

  rec.stop();

  return new Promise(res=>{
    rec.onstop = ()=>{
      const blob = new Blob(chunks, {type:"video/webm"});
      res(blob);
    };
  });
}

function draw(ctx, url, w, h){
  return new Promise(res=>{
    const img = new Image();
    img.onload = ()=>{
      ctx.fillStyle = "#000";
      ctx.fillRect(0,0,w,h);
      ctx.drawImage(img, 0, 0, w, h);
      res();
    };
    img.src = url;
  });
}

function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }

// ------------------------------
// UI
// ------------------------------
$('ttsBtn').onclick = async ()=>{
  const p = $('prompt').value.trim();
  if (!p) return status("Isi teks dulu.");

  await speak(p);
};

$('genImgBtn').onclick = async ()=>{
  const p = $('prompt').value.trim();
  if (!p) return status("Isi teks dulu.");

  const url = await generateImage(p);
  
  const d = document.createElement("div");
  d.className = "thumb";
  d.innerHTML = `<img src="${url}" />`;
  $('thumbs').appendChild(d);

  status("Gambar dibuat (placeholder).");
};

$('genVideoBtn').onclick = async ()=>{
  const p = $('prompt').value.trim();
  if (!p) return status("Isi teks dulu.");

  const n = Math.max(1, parseInt($('numFrames').value));
  const sec = Math.max(1, parseFloat($('frameDuration').value));

  status("Membuat gambar untuk video...");

  const frames = [];
  for (let i=0; i<n; i++){
    const url = await generateImage(p + " | frame " + (i+1));
    frames.push(url);

    const d = document.createElement("div");
    d.className = "thumb";
    d.innerHTML = `<img src="${url}" />`;
    $('thumbs').appendChild(d);
  }

  status("Merender video...");

  const blob = await createVideo(frames, sec);
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "video_ai.webm";
  a.textContent = "Unduh Video (WEBM)";
  a.style.color = "#6ef";
  a.style.display = "block";
  a.style.marginTop = "10px";

  $('status').innerHTML = "Video selesai dirender:<br/>";
  $('status').appendChild(a);
};

status("Siap digunakan.");
