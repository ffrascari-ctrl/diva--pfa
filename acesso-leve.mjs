// Create the low-bandwidth directory from exactly the same course used by the app.
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function readData(html, name) {
  const line = html.split('\n').find(s => s.startsWith('const ' + name + '='))
  if (!line) throw new Error('Dados ausentes: ' + name)
  return JSON.parse(line.slice(line.indexOf('=') + 1).replace(/;\s*$/, ''))
}
function videoList(group) {
  return '<details><summary>' + escape(group.title.split(' – ')[0]) + ' <small>' + group.lessons.length + ' vídeos</small></summary><ol>' +
    group.lessons.map(lesson => {
      const url = new URL(lesson.video)
      if (url.protocol !== 'https:' || !/^(www\.)?(youtube\.com|youtu\.be)$/.test(url.hostname)) throw new Error('Link de vídeo inválido')
      return '<li><a href="' + escape(url.href) + '" rel="noreferrer">' + escape(lesson.title) + '</a></li>'
    }).join('') + '</ol></details>'
}
export function lightDirectory(extraVideos) {
  return {
    name:'diva-acesso-leve',
    apply:'build',
    enforce:'post',
    generateBundle(_,bundle) {
      const html=String(bundle['index.html'].source)
      const modules=readData(html,'CORE_COURSE').modules
      const classes=modules.find(m=>m.id==='pfa-aulas-gravadas')
      for(const lesson of extraVideos) if(!classes.lessons.some(l=>l.video===lesson.video))classes.lessons.push(lesson)
      const kids=readData(html,'KIDS_MODULE')
      const study=modules.filter(m=>m!==classes && m.id!==kids.id)
      const rows=study.map((m,i)=>'<a class="module" href="/?entrar=1&amp;modulo='+encodeURIComponent(m.id)+'"><span>'+String(i+1).padStart(2,'0')+'</span>'+escape(m.title)+'</a>').join('')
      const source=`<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#12313d">
<title>Divã PFA | Acesso rápido às aulas</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{background:#f8f5ed;font:16px/1.4 system-ui,sans-serif;color:#122d3b;margin:0}
header,main{max-width:660px;margin:auto;padding:0 18px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:18px;padding-bottom:18px;border-bottom:1px solid #c9cbbf}
b{font:23px Georgia,serif;letter-spacing:.04em}a{color:#115c55;text-underline-offset:4px}
header a{font-size:14px}h1,h2{font:normal 32px/1.1 Georgia,serif;margin:24px 0 8px}h2{font-size:25px}
p{color:#415d5e;font-size:15px;margin:8px 0 18px}details{margin:10px 0}summary,.join{padding:15px 16px;cursor:pointer;color:white;background:#12313d;border-radius:10px;font-weight:600}
small{float:right;font-size:13px;line-height:23px;font-weight:400}ol{margin:8px 0;padding-left:34px;color:#526d69}li a,.module{display:block;padding:13px 0;text-decoration:none;border-bottom:1px solid #d9dbd3}
.module{display:flex;gap:16px;align-items:baseline}.module span{color:#77603c;font-size:13px}a:hover{text-decoration:underline}.join{background:#155e56;display:block;text-align:center;text-decoration:none;margin:18px 0}footer{padding:28px 0 38px}a:focus-visible,summary:focus-visible{outline:3px solid #b29059;outline-offset:3px}
@media(max-width:370px){summary{padding:12px;font-size:15px}small{float:none;margin-left:4px}header a{font-size:13px}}
</style></head>
<body><header><b>DIVÃ PFA</b><a href="/?entrar=1">Abrir app completo</a></header>
<main><h1>Acesso rápido às aulas</h1><p>Psicanálise da Formação Afetiva</p>
${videoList(classes)}${videoList(kids)}
<a class="join" href="/inscricao.html">Fazer minha inscrição gratuita</a>
<h2>Estudo por módulos</h2><p>Escolha um tema para abrir as lições no Divã.</p>
${rows}
<footer><a href="/?entrar=1">Voltar ao início do Divã</a></footer></main></body></html>`
      this.emitFile({type:'asset',fileName:'leve.html',source})
    }
  }
}
