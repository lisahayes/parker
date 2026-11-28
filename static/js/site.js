(function(){
  var root=document.documentElement;
  var btn=document.getElementById('mob-toggle');
  var drawer=document.getElementById('mob-drawer');
  var overlay=document.getElementById('mob-overlay');
  var closeBtn=document.getElementById('mob-close');
  function setOpen(open){
    root.classList.toggle('nav-open',open);
    root.classList.toggle('nav-locked',open);
    if(btn){btn.setAttribute('aria-expanded',open?'true':'false');}
    if(drawer){drawer.setAttribute('aria-hidden',open?'false':'true');}
    if(open&&closeBtn){closeBtn.focus();}
  }
  if(btn){btn.addEventListener('click',function(){setOpen(!root.classList.contains('nav-open'));});}
  if(overlay){overlay.addEventListener('click',function(){setOpen(false);});}
  if(closeBtn){closeBtn.addEventListener('click',function(){setOpen(false);if(btn){btn.focus();}});}
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&root.classList.contains('nav-open')){setOpen(false);if(btn){btn.focus();}}});
  window.addEventListener('resize',function(){if(window.innerWidth>768&&root.classList.contains('nav-open')){setOpen(false);}});
  if(drawer){drawer.addEventListener('click',function(e){if(e.target.tagName==='A'){setOpen(false);}});}

  var qs=document.querySelectorAll('.faq-q');
  for(var i=0;i<qs.length;i++){
    qs[i].addEventListener('click',function(){
      var item=this.parentNode;var panel=item.querySelector('.faq-a');
      var open=!item.classList.contains('open');
      item.classList.toggle('open',open);
      this.setAttribute('aria-expanded',open?'true':'false');
      panel.style.maxHeight=open?panel.scrollHeight+'px':'0px';
    });
  }

  var evs=['click','change','input'];
  for(var k=0;k<evs.length;k++){
    (function(ev){
      var els=document.querySelectorAll('[data-on'+ev+']');
      for(var j=0;j<els.length;j++){
        (function(el){
          var code=el.getAttribute('data-on'+ev);
          el.addEventListener(ev,function(){(new Function(code)).call(el);});
        })(els[j]);
      }
    })(evs[k]);
  }
})();
