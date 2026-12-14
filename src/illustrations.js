let bookPending=false;const bookPhoto=new Image()
bookPhoto.onload=()=>{if(!panel.hidden){bookPending=true;return}bookPending=false
const old=labId;for(let i of [3,4]){if(gl)gl.deleteTexture(textures[i]);textures[i]=texturePage(i)}labId=old;dirty=true}
bookPhoto.src='data:image/jpeg;base64,@@base64:images/microscope.jpg@@'
let leafMode=false,leafArt,leafTexture
function leafPage(on){
const index=2*labId
if(on){
if(!leafArt)leafArt=textures[index]
leafMode=true
if(leafTexture&&gl)gl.deleteTexture(leafTexture)
leafTexture=texturePage(index);textures[index]=leafTexture;leafMode=false
}else{
textures[index]=leafArt;leafArt=null
C.style.transform='';room.style.scale=''
modelCanvas.style.filter=''
}
render()
}
function printPage(p,i){if(i>=7){atlas.page(p,i);return}if(i===5||i===6){onion.page(p,i);return}
if(leafMode){
p.fillStyle='#395b44';p.font='bold 36px serif'
p.fillText(names[labId],64,128)
p.fillRect(64,162,640,2)
p.font='24px sans-serif';p.fillText('观察记录   /   '+(variant?'秋叶':'绿叶'),64,932)
p.drawImage(spec,63,220,642,642)
return
}

let k=Math.ceil(i/2),right=i%2===0;if(k===2){labId=2;specimen();brush.drawImage(spec,600,600,336,336,0,0,640,640);glass.needsUpdate=true}
p.fillStyle='#165b54';p.font='bold 28px sans-serif';p.fillText('微 观 世 界     /     0'+(k+1),65,96);p.fillRect(65,123,638,4)
p.font='bold 50px sans-serif';p.fillText(right?names[k]:asks[k],65,223)
p.fillStyle='#e1ecdd';p.beginPath();p.roundRect(64,285,640,530,30);p.fill()
if(right&&k===2&&underlayMode){
p.save();p.translate(384,550);p.strokeStyle='#b1c8b6';p.lineWidth=3
for(let r of [164,178]){p.beginPath();p.arc(0,0,r,0,7);p.stroke()}
for(let a=0;a<60;a++){p.rotate(Math.PI/30);p.fillStyle='#96b5a4';p.fillRect(-1,-178,2,a%5?6:14)}p.restore()
}else if(right&&renderer){configure(k);if(k===2){ocular.visible=false;scope.position.x=0;scope.scale.setScalar(1.14)}rig.rotation.x=k===1?.82:.42;rig.rotation.y=-.18;renderer.setSize(640,640,false);renderer.render(world,eyeLab);p.drawImage(renderer.domElement,64,225);if(k===2)scope.scale.setScalar(1)}else p.drawImage(spec,65,290,638,515)
p.fillStyle='#19534e';p.font='bold 34px sans-serif';p.fillText(right?(k===2?(underlayMode?'观察镜身上的各个部件':'轻触显微镜  ·  从书页中取出'):'轻触插图  ·  开始实验'):goals[k],66,900,640);p.font='26px sans-serif';p.fillText(k===2?'绿草履虫 · Deuterostome / CC BY-SA 3.0':right?'沿页角向左拖动翻页':'观察记录   /   先猜一猜，再动手验证',66,970)
}
