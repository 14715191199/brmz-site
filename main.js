/* 本然明照：星空背景 */
(function(){var c=document.getElementById('stars');if(!c)return;var x=c.getContext('2d'),stars=[];
function resize(){c.width=innerWidth;c.height=innerHeight;
 stars=Array.from({length:Math.min(180,innerWidth/6)},function(){return{x:Math.random()*c.width,y:Math.random()*c.height,r:Math.random()*1.4+.3,p:Math.random()*6.28}});}
function draw(t){x.clearRect(0,0,c.width,c.height);
 stars.forEach(function(s){var a=.35+.65*Math.abs(Math.sin(t/1400+s.p));
  x.beginPath();x.arc(s.x,s.y,s.r,0,6.29);x.fillStyle='rgba(240,230,200,'+a+')';x.fill();});
 requestAnimationFrame(draw);}
addEventListener('resize',resize);resize();requestAnimationFrame(draw);})();
