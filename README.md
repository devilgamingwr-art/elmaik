# المايك — استوديو السمع

لعبة إنجليزي للاستماع: الصوت هو السؤال، والطالب يختار الصح من المكتوب.
مبنية كصفحة واحدة ثابتة (HTML + CSS + JS)، من غير سيرفر ومن غير أي طلب شبكة وقت التشغيل.

## التشغيل

افتح `index.html` من أي متصفح حديث، أو ارفع المجلد كما هو على أي استضافة ثابتة.

## الملفات

- `index.html` — الهيكل.
- `css/style.css` — الشكل.
- `js/content.js` — **المحتوى**. كل الكلمات والجمل والأسئلة هنا.
- `js/audio.js` — مؤثرات Web Audio + مدير الصوت الإنجليزي (speech synthesis).
- `js/app.js` — محرك اللعبة والشاشات.
- `sw.js` — كاش للعمل بدون نت بعد أول زيارة.

## شكل المحتوى

```js
l1: { id, audio: 'ship', choices: ['ship','sheep','shop','chip'], answer: 'ship', hint: '…' }
l2: { id, audio: 'I have lived in Cairo for five years.',
      choices: ['…', '…', '…'], answer: 0, hint: '…' }
l3: { id, audio: 'Sara goes to school by bus every morning.',
      q: 'How does Sara go to school?', qAr: '…',
      choices: ['By bus','By car','On foot','By train'], answer: 0, hint: '…' }
```

`answer` في `l1` هو نص الاختيار الصح، وفي `l2`/`l3` رقمه (يبدأ من 0).
الاختيارات بتتخلط كل جولة، فالترتيب في الملف مش مهم.

## ملاحظات

- كل المؤثرات بتتولد في المتصفح (Web Audio)، مفيش ملفات صوت في الريبو.
- الصوت الإنجليزي من `speechSynthesis`. لو الجهاز مش فيه صوت إنجليزي، اللعبة تقول كده وتشتغل بالقراءة.
- مفيش أي تتبّع ولا إعلانات ولا خدمات خارجية.
