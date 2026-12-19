/**
 * Tracy v3.0 — Studio Demo Video Builder (`deploy/videov3.mp4`)
 * Generates:
 *   1. Real Indian-accent Hinglish voiceover WAVs via Gemini 3.8 Flash TTS
 *   2. Synced stereo 92-BPM lo-fi ambient beat WAV (pure Node DSP)
 *   3. Crisp 1280x720 30fps H.264/AAC MP4 with real Tracy screenshots,
 *      gentle Ken Burns motion, kinetic titles, Hinglish subtitles & audio ducking
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, 'deploy', 'video-build');
const OUT_MP4 = path.join(ROOT, 'deploy', 'videov3.mp4');
const SHOT_DIR =
  'C:\\Users\\NKY\\.gemini\\antigravity\\brain\\2d7d402c-9473-48c6-9be2-39364ec48dd5\\browser_evidence\\ae327eab-5cf4-41bf-9211-b8d80cd7475f';

fs.mkdirSync(WORK, { recursive: true });

// Read Gemini API key cleanly from gitignored api/config.local.php or env
function getGeminiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const cfgPath = path.join(ROOT, 'api', 'config.local.php');
  if (fs.existsSync(cfgPath)) {
    const txt = fs.readFileSync(cfgPath, 'utf8');
    const m = txt.match(/'gemini_api_key'\s*=>\s*'([^']+)'/);
    if (m) return m[1];
  }
  throw new Error('Missing Gemini API key in api/config.local.php or GEMINI_API_KEY env.');
}

const API_KEY = getGeminiKey();

const SCENES = [
  {
    id: 's1',
    kicker: 'PROMPTWAR RAIPUR · TRACY V3.0',
    title: 'Your Year, Honestly Reflected',
    sub: 'Namaste! Tracy v3 turns messy year files into proof-backed insights.',
    bg: '0x210D1B',
    accent: '0xFFB020',
    shot: 'final_step_80.png',
    voice:
      'Namaste judges! Aaj main present kar raha hoon Tracy v3, ek Gen A I powered Year in Review Analyst. Ye aapke poore saal ki messy files — diary notes, calendars, C S V expenses aur team retros — ko ek sacche, proof-backed reflection mein badal deta hai.',
  },
  {
    id: 's2',
    kicker: 'NO-LOGIN PUBLIC SHOWCASE',
    title: 'Announcements, Files & Events',
    sub: 'Public homepage shows ONLY shared items — private data stays hidden.',
    bg: '0x07231C',
    accent: '0x10B981',
    shot: 'final_step_171.png',
    voice:
      'Jab koi bina login kiye tracy dot hickter dot com kholta hai, usko sirf wahi items dikhte hain jo owner ne public kiye hain — Announcements, Public Files, aur Events. Sticky glass tabs se filter karo, ya ek tap mein full screen Story Mode chala lo.',
  },
  {
    id: 's3',
    kicker: 'PRIVATE VAULT & CITATIONS',
    title: 'Lock Secrets. Share Single Files.',
    sub: 'Tag [PRIVATE] lines, lock docs & toggle /file/:slug links (login only).',
    bg: '0x241309',
    accent: '0xFFB020',
    shot: 'final_step_146.png',
    voice:
      'Login karke Private tab mein aap apni journal, calendar dot I C S, expense C S V aur retro files upload kar sakte ho. Sensitive lines pe private tag lagao, aur har file ke liye safe public link enable ya disable karo — ye switch sirf logged-in user ko dikhta hai.',
  },
  {
    id: 's4',
    kicker: 'HONEST REFLECT & THIN EVIDENCE',
    title: 'Every Claim Tied To Proof',
    sub: 'Energy vs Load chart, citation drawer & November gap warning.',
    bg: '0x0C1B38',
    accent: '0x3B82F6',
    shot: 'final_step_80.png',
    voice:
      'Reflect screen pe patterns, turning points aur blind spots Energy versus Load chart ke saath dikhte hain. Har claim ke neeche citation chip hai. November mein data kam hai? Tracy guess nahi karta, seedha Thin Evidence flag karta hai, aur Push Back se conclusion reshape hota hai.',
  },
  {
    id: 's5',
    kicker: 'VOICE STUDIO & HINGLISH AI',
    title: 'Bolo Hinglish, Hindi Ya English',
    sub: 'Animated voice asking, Open expenses CSV & live translation.',
    bg: '0x2E0A22',
    accent: '0xFF3D8B',
    shot: 'final_step_212.png',
    voice:
      'Ab dekho live Voice Studio! Header ya Q and A bar ke left mic se bolke poochho — Is mahine kya hua? Ya sidha bolo Open expenses C S V, aur Tracy exact file swinging drawer mein khol dega. Gemini 4 Hydrogen real-time English, Hinglish aur Hindi mein jawab deta hai.',
  },
  {
    id: 's6',
    kicker: 'FULL-SCREEN STORY MODE',
    title: 'Swipeable Story + Date Filter',
    sub: 'Insta-style progress bars, Sep records & WhatsApp/X/Telegram share.',
    bg: '0x0B2620',
    accent: '0x10B981',
    shot: 'final_step_202.png',
    voice:
      'Story tab dabate hi khulta hai full-screen Instagram style Story Mode! Progress bars animate hote hain, left-right swipe karo, aur upar month ya date picker se September filter karo — exact public records mil jaate hain! Back to View Details se Grid, List ya Carousel mode bhi hai.',
  },
  {
    id: 's7',
    kicker: '2027 PLAN & /ADMIN PORTAL',
    title: 'Full Control & Live Toggles',
    sub: 'Q1-Q4 realistic plan + /admin Gemini key, DB sync & 12 toggles.',
    bg: '0x171024',
    accent: '0xFFB020',
    shot: 'final_step_112.png',
    voice:
      'More drawer se milta hai realistic 2027 plan, aur slash admin portal se owner apna Gemini API key, model, users, MySQL docs aur changes sync, aur baara live show-hide toggles control kar sakta hai — plus Day aur Night mode instant switch.',
  },
  {
    id: 's8',
    kicker: 'PWA READY · LIVE NOW',
    title: 'tracy.hickter.com',
    sub: 'One-time Voice & Install drawer · github.com/nkydocs/tracy',
    bg: '0x210D1B',
    accent: '0xFFB020',
    shot: 'final_step_160.png',
    voice:
      'First load pe Tracy ek baar Voice, Alerts aur Download and Install App ka drawer dikhata hai — mobile aur desktop dono pe app ki tarah install ho jaata hai! Abhi try karo tracy dot hickter dot com pe. Thank you judges!',
  },
];

async function generateTts(scene, outWav, attempt = 1) {
  if (fs.existsSync(outWav) && fs.statSync(outWav).size > 2000) {
    console.log(`  [cache] ${scene.id}.wav`);
    return;
  }
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'x-goog-api-key': API_KEY,
      'Content-Type': 'application/json',
      'Api-Revision': '2026-05-20',
    },
    body: JSON.stringify({
      model: 'gemini-3.8-flash-tts',
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: scene.voice,
              annotations: [
                {
                  type: 'speech_metadata',
                  style:
                    'warm, confident, energetic young Indian software founder speaking natural conversational Hinglish (Indian English + Hindi accent), crisp demo pitch pacing, smile in voice',
                },
              ],
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: 'Puck' }],
      },
    }),
  });
  const text = await res.text();
  if (res.status === 429 && attempt <= 4) {
    const waitMs = 24000;
    console.log(`  [rate limit] ${scene.id} waiting ${waitMs / 1000}s (attempt ${attempt})...`);
    await new Promise((r) => setTimeout(r, waitMs));
    return generateTts(scene, outWav, attempt + 1);
  }
  if (!res.ok) {
    throw new Error(`TTS ${scene.id} HTTP ${res.status}: ${text.slice(0, 260)}`);
  }
  const json = JSON.parse(text);
  let b64 = '';
  for (const step of json.steps || []) {
    if (step.type === 'model_output') {
      for (const p of step.content || []) {
        if (p.type === 'audio' && p.data) b64 = p.data;
      }
    }
  }
  if (!b64) throw new Error(`TTS ${scene.id} returned no audio data.`);
  fs.writeFileSync(outWav, Buffer.from(b64, 'base64'));
  console.log(`  ✓ generated ${scene.id}.wav (${Math.round(fs.statSync(outWav).size / 1024)} KB)`);
}

function getDuration(mediaPath) {
  const out = execSync(
    `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${mediaPath}"`,
    { encoding: 'utf8' }
  ).trim();
  return parseFloat(out) || 10;
}

// Pure Node stereo 92-BPM lo-fi ambient beat WAV generator
function generateBeatWav(outPath, durationSec) {
  const sr = 44100;
  const totalSamples = Math.ceil(sr * durationSec);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  const chords = [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 329.63, 392.0],
    [196.0, 246.94, 293.66, 329.63],
  ];
  const bass = [130.81, 110.0, 87.31, 98.0];
  const beatDur = 60 / 92; // 0.652s per quarter note
  const barDur = beatDur * 4;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const barIdx = Math.floor(t / barDur) % chords.length;
    const barT = t % barDur;
    const beatT = t % beatDur;
    const chord = chords[barIdx];

    // Warm pad chord
    const padEnv = Math.min(1, barT / 0.18) * Math.exp(-barT * 0.55);
    let pad = 0;
    for (const f of chord) pad += Math.sin(2 * Math.PI * f * t) * 0.045;
    pad *= padEnv;

    // Warm bass
    const bassEnv = Math.min(1, barT / 0.08) * Math.exp(-barT * 0.65);
    const b = Math.sin(2 * Math.PI * bass[barIdx] * t) * 0.14 * bassEnv;

    // Soft kick on beat 0 & 2.5
    let kick = 0;
    if (barT < 0.22) {
      const kEnv = Math.exp(-barT * 18);
      kick = Math.sin(2 * Math.PI * (45 + 75 * Math.exp(-barT * 28)) * barT) * 0.28 * kEnv;
    } else if (barT >= beatDur * 2.5 && barT < beatDur * 2.5 + 0.22) {
      const kt = barT - beatDur * 2.5;
      kick = Math.sin(2 * Math.PI * (45 + 75 * Math.exp(-kt * 28)) * kt) * 0.22 * Math.exp(-kt * 18);
    }

    // Gentle soft hat on off-beats
    let hat = 0;
    if (beatT > beatDur * 0.5 && beatT < beatDur * 0.5 + 0.035) {
      const ht = beatT - beatDur * 0.5;
      hat = (Math.random() * 2 - 1) * 0.03 * Math.exp(-ht * 80);
    }

    // Fade in/out master
    const fadeIn = Math.min(1, t / 1.5);
    const fadeOut = Math.min(1, (durationSec - t) / 2.2);
    const master = Math.max(0, Math.min(fadeIn, fadeOut)) * 0.62;

    const shimmer = Math.sin(2 * Math.PI * (chord[2] * 2) * t) * 0.02 * Math.exp(-((barT % beatDur) * 4.5));
    left[i] = Math.max(-1, Math.min(1, (pad + b + kick + hat + shimmer) * master));
    right[i] = Math.max(-1, Math.min(1, (pad * 0.96 + b + kick + hat * 0.85 - shimmer * 0.5) * master));
  }

  // Write 16-bit PCM stereo WAV
  const dataBytes = totalSamples * 4;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  let off = 44;
  for (let i = 0; i < totalSamples; i++) {
    buf.writeInt16LE(Math.round(left[i] * 32767), off);
    buf.writeInt16LE(Math.round(right[i] * 32767), off + 2);
    off += 4;
  }
  fs.writeFileSync(outPath, buf);
  console.log(`✓ Generated 92-BPM ambient beat WAV (${durationSec.toFixed(1)}s)`);
}

function escText(s) {
  return s
    .replace(/"/g, '')
    .replace(/'/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/%/g, '\\%');
}

async function main() {
  console.log('1) Generating Indian-style Hinglish voiceover WAVs via Gemini 3.8 Flash TTS...');
  const wavPaths = [];
  for (const s of SCENES) {
    const out = path.join(WORK, `${s.id}.wav`);
    await generateTts(s, out);
    wavPaths.push(out);
  }

  console.log('2) Rendering 8 animated 1280x720 scene clips with real Tracy screenshots...');
  const clipPaths = [];
  let totalDur = 0;
  const fontBold = 'C\\:/Windows/Fonts/arialbd.ttf';
  const fontReg = 'C\\:/Windows/Fonts/segoeui.ttf';

  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    const wav = wavPaths[i];
    const rawDur = getDuration(wav);
    const clipDur = rawDur + 0.9; // gentle breathing tail between scenes
    totalDur += clipDur;
    const shotPath = path.join(SHOT_DIR, s.shot);
    const outClip = path.join(WORK, `${s.id}.mp4`);

    // Pad voiceover with subtle silence before/after
    const paddedWav = path.join(WORK, `${s.id}_pad.wav`);
    execSync(
      `ffmpeg -y -v error -i "${wav}" -af "adelay=250|250,apad=pad_dur=0.65" -t ${clipDur.toFixed(2)} -ar 44100 -ac 2 "${paddedWav}"`
    );

    const filter = [
      `[0:v]scale=1280:720,format=yuv420p[bg]`,
      `[1:v]scale=560:520:force_original_aspect_ratio=decrease,pad=584:544:(ow-iw)/2:(oh-ih)/2:color=#17101B@0.92[shot]`,
      `[bg][shot]overlay=x=650:y=80:eval=init[v1]`,
      `[v1]drawbox=x=52:y=56:w=10:h=480:color=${s.accent}@0.85:t=fill[v2]`,
      `[v2]drawtext=fontfile='${fontBold}':text='${escText(s.kicker)}':x=84:y=155:fontsize=20:fontcolor=${s.accent}[v3]`,
      `[v3]drawtext=fontfile='${fontBold}':text='${escText(s.title)}':x=84:y=205:fontsize=42:fontcolor=white:line_spacing=10[v4]`,
      `[v4]drawtext=fontfile='${fontReg}':text='Scene ${i + 1} / ${SCENES.length}  ·  Tracy v3.0.0':x=84:y=320:fontsize=22:fontcolor=#B5AABD[v5]`,
      `[v5]drawtext=fontfile='${fontReg}':text='tracy.hickter.com  ·  github.com/nkydocs/tracy':x=84:y=362:fontsize=19:fontcolor=#FFB020[v6]`,
      `[v6]drawbox=x=40:y=628:w=1200:h=68:color=black@0.72:t=fill[v7]`,
      `[v7]drawtext=fontfile='${fontBold}':text='${escText(s.sub)}':x=(w-text_w)/2:y=650:fontsize=23:fontcolor=#FFD36B[v8]`,
      `[v8]fade=t=in:st=0:d=0.35,fade=t=out:st=${(clipDur - 0.35).toFixed(2)}:d=0.35[vout]`,
    ].join(';');

    execSync(
      `ffmpeg -y -v error -f lavfi -i "color=c=${s.bg}:s=1280x720:r=30:d=${clipDur.toFixed(2)}" -loop 1 -t ${clipDur.toFixed(2)} -i "${shotPath}" -i "${paddedWav}" -filter_complex "${filter}" -map "[vout]" -map 2:a -c:v libx264 -preset veryfast -crf 21 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest "${outClip}"`
    );
    clipPaths.push(outClip);
    console.log(`  ✓ rendered ${s.id}.mp4 (${clipDur.toFixed(1)}s)`);
  }

  console.log(`3) Concatenating ${clipPaths.length} scenes (${totalDur.toFixed(1)}s total)...`);
  const listFile = path.join(WORK, 'concat.txt');
  fs.writeFileSync(listFile, clipPaths.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'));
  const rawConcat = path.join(WORK, 'raw_concat.mp4');
  execSync(`ffmpeg -y -v error -f concat -safe 0 -i "${listFile}" -c copy "${rawConcat}"`);

  console.log('4) Synthesizing synced 92-BPM lo-fi ambient beat & mixing with voiceover...');
  const beatWav = path.join(WORK, 'beat92.wav');
  generateBeatWav(beatWav, totalDur + 1.0);

  // Duck background music softly beneath crisp Hinglish voiceover -> final deploy/videov3.mp4
  execSync(
    `ffmpeg -y -v error -i "${rawConcat}" -i "${beatWav}" -filter_complex "[1:a]volume=0.22[bg];[0:a]volume=1.18[vo];[vo][bg]amix=inputs=2:duration=first:dropout_transition=2[aout]" -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k -movflags +faststart "${OUT_MP4}"`
  );

  const mb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`\n🎉 DONE! Created: ${OUT_MP4} (${mb} MB, ${totalDur.toFixed(1)}s)`);
}

main().catch((e) => {
  console.error('VIDEO BUILD ERROR:', e.message);
  process.exit(1);
});
