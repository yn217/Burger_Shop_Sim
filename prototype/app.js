const ingredients = [
  {name:"プレーンバンズ",icon:"🍔",group:"バンズ",cost:30},{name:"全粒粉バンズ",icon:"🥯",group:"バンズ",cost:42},{name:"ブリオッシュバンズ",icon:"🍞",group:"バンズ",cost:52},{name:"ごまバンズ",icon:"🍔",group:"バンズ",cost:38},{name:"チーズバンズ",icon:"🧀",group:"バンズ",cost:58},{name:"ライスバンズ",icon:"🍚",group:"バンズ",cost:45},
  {name:"ビーフパティ",icon:"🥩",group:"パティ",cost:73},{name:"ダブルビーフ",icon:"🥩",group:"パティ",cost:125},{name:"てりやきパティ",icon:"🥩",group:"パティ",cost:84},{name:"チキンパティ",icon:"🍗",group:"パティ",cost:76},{name:"フィッシュパティ",icon:"🐟",group:"パティ",cost:82},{name:"ポークパティ",icon:"🥓",group:"パティ",cost:88},{name:"ビーフカツ",icon:"🍖",group:"パティ",cost:60},{name:"かつめし風カツ",icon:"🍖",group:"パティ",cost:68},
  {name:"レタス",icon:"🥬",group:"野菜",cost:12},{name:"トマト",icon:"🍅",group:"野菜",cost:12},{name:"レッドオニオン",icon:"🧅",group:"野菜",cost:8},{name:"キャベツ",icon:"🥬",group:"野菜",cost:10},{name:"アボカド",icon:"🥑",group:"野菜",cost:35},{name:"ピクルス",icon:"🥒",group:"野菜",cost:10},
  {name:"チェダーチーズ",icon:"🧀",group:"トッピング",cost:28},{name:"ベーコン",icon:"🥓",group:"トッピング",cost:35},{name:"目玉焼き",icon:"🍳",group:"トッピング",cost:27},{name:"フライドオニオン",icon:"🧅",group:"トッピング",cost:18},{name:"加古川牛のしぐれ煮",icon:"🥩",group:"その他",cost:92},
  {name:"特製デミグラスソース",icon:"🥣",group:"ソース",cost:16},{name:"照り焼きソース",icon:"🟤",group:"ソース",cost:18},{name:"マスタード",icon:"🟡",group:"ソース",cost:12},{name:"タルタルソース",icon:"🥣",group:"ソース",cost:20},{name:"チーズソース",icon:"🧀",group:"ソース",cost:18}
];
let layers = [
  {name:"バンズ（上）",icon:"🍔",cost:30},{name:"レタス",icon:"🥬",cost:12},{name:"トマト",icon:"🍅",cost:12},{name:"レッドオニオン",icon:"🧅",cost:8},{name:"ビーフカツ",icon:"🍖",cost:60},{name:"デミグラスソース",icon:"🥣",cost:16},{name:"キャベツ",icon:"🥬",cost:10},{name:"ビーフパティ",icon:"🥩",cost:73},{name:"バンズ（下）",icon:"🍔",cost:40}
];
let category="バンズ", selectedLayer=-1, undoStack=[], redoStack=[], speed=1, gameMinutes=12*60+34, sales=85760, toastTimer=0, orderTotal=54740, productExtra=0;
const titleScreen=document.getElementById("title-screen"), shell=document.getElementById("game-shell");
const views=Array.from(document.querySelectorAll(".view"));
function showView(name){
  titleScreen.classList.add("hidden");shell.classList.remove("hidden");
  views.forEach(function(view){view.classList.toggle("hidden",view.id!=="view-"+name);});
  document.querySelectorAll(".main-nav [data-screen]").forEach(function(b){b.classList.toggle("selected",b.dataset.screen===name || (name==="operation"&&b.dataset.screen==="dashboard"));});
}
function showTitle(){shell.classList.add("hidden");titleScreen.classList.remove("hidden");}
function toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.classList.remove("show");},2300);}
function openModal(title,body){document.getElementById("modal-title").textContent=title;document.getElementById("modal-body").textContent=body;document.getElementById("modal").classList.remove("hidden");}
function closeModal(){document.getElementById("modal").classList.add("hidden");}
function renderIngredients(){
  const grid=document.getElementById("ingredient-grid");grid.innerHTML="";
  ingredients.filter(function(item){return item.group===category;}).forEach(function(item){
    const button=document.createElement("button");button.className="ingredient-tile";
    button.innerHTML='<span class="food-icon"></span><span class="ingredient-name"></span><span class="ingredient-cost"></span>';
    button.querySelector(".food-icon").textContent=item.icon;button.querySelector(".ingredient-name").textContent=item.name;button.querySelector(".ingredient-cost").textContent="+¥"+item.cost;
    button.addEventListener("click",function(){addLayer(item);});grid.appendChild(button);
  });
  if(!grid.children.length){grid.textContent="このカテゴリには表示可能な素材がありません。";}
}
function renderLayers(){
  const list=document.getElementById("layer-list");list.innerHTML="";
  layers.forEach(function(layer,index){
    const button=document.createElement("button");button.className="composition-item"+(index===selectedLayer?" selected":"");
    button.innerHTML='<span class="layer-icon"></span><span class="layer-name"></span>';
    button.querySelector(".layer-icon").textContent=layer.icon;button.querySelector(".layer-name").textContent=layer.name;
    button.title="選択してBackspaceで削除";button.addEventListener("click",function(){selectedLayer=index;renderLayers();});list.appendChild(button);
  });
  const cost=layers.reduce(function(sum,item){return sum+item.cost;},0);
  document.getElementById("recipe-cost").textContent="¥"+cost.toLocaleString("ja-JP");
  const price=Number(document.getElementById("recipe-price").value)||680;
  const margin=price-cost;document.getElementById("recipe-margin").textContent="¥"+margin.toLocaleString("ja-JP")+" ("+(price?Math.round(margin/price*1000)/10:0)+"%)";
}
function snapshot(){undoStack.push(JSON.stringify(layers));if(undoStack.length>30)undoStack.shift();redoStack=[];}
function addLayer(item){if(layers.length>=24){toast("レイヤー上限（24層）です");return;}snapshot();const at=Math.max(0,layers.length-1);layers.splice(at,0,{name:item.name,icon:item.icon,cost:item.cost});selectedLayer=at;renderLayers();}
function removeSelected(){if(selectedLayer<0){toast("取り外す素材を選んでください");return;}if(selectedLayer===0||selectedLayer===layers.length-1){toast("上下のバンズは外せません");return;}snapshot();layers.splice(selectedLayer,1);selectedLayer=-1;renderLayers();}
function undo(){if(!undoStack.length){toast("これ以上戻せません");return;}redoStack.push(JSON.stringify(layers));layers=JSON.parse(undoStack.pop());selectedLayer=-1;renderLayers();}
function redo(){if(!redoStack.length){toast("やり直す内容がありません");return;}undoStack.push(JSON.stringify(layers));layers=JSON.parse(redoStack.pop());selectedLayer=-1;renderLayers();}
function saveRecipe(){localStorage.setItem("burger-shop-sim-recipe",JSON.stringify({name:document.getElementById("recipe-name").value,price:document.getElementById("recipe-price").value,layers:layers}));toast("レシピを保存しました");}
function registerRecipe(){saveRecipe();toast("加古川駅前店の販売メニューに登録しました");}
function openSettings(){openModal("⚙ システム設定","音量・解像度・演出速度を設定できます。");}

document.querySelectorAll("[data-screen]").forEach(function(button){button.addEventListener("click",function(){showView(button.dataset.screen);});});
document.querySelectorAll("[data-action]").forEach(function(button){button.addEventListener("click",function(){
  const a=button.dataset.action;
  if(a==="new-game"||a==="continue")showView("dashboard");
  else if(a==="settings")openSettings();
  else if(a==="exit")openModal("ゲーム終了","試作画面のため、ウィンドウを閉じる操作は行いません。");
  else if(a==="close-modal")closeModal();
  else if(a==="undo")undo();else if(a==="redo")redo();else if(a==="save-recipe")saveRecipe();else if(a==="register-recipe")registerRecipe();
  else if(a==="delete-layer")removeSelected();else if(a==="compare-recipe")toast("保存済みレシピとの比較を表示します");
  else if(a==="register-product")toast("商品をメニューに登録しました");else if(a==="create-set")toast("セットの組み合わせ画面を開きました");
  else if(a==="product-preview")toast("完成イメージをプレビューしています");else if(a==="day-report")showView("report");
  else if(a==="place-order"){orderTotal+=10000;document.querySelector(".order-total strong").textContent="¥"+orderTotal.toLocaleString("ja-JP");toast("発注を確定しました");}
  else if(a==="save-shift")toast("今週のシフトを確定しました");else if(a==="hire")toast("採用候補一覧を開きました");else if(a==="training")toast("育成・研修メニューを開きました");
  else if(a==="auto-schedule")toast("人員配置を自動調整しました");else if(a==="research")toast("新鮮野菜の調達研究を開始しました");
  else if(a==="advice")openModal("経営アドバイス","人気商品の在庫を補充し、ランチ時間帯の調理担当を増やしましょう。");
  else if(a==="equipment")openModal("設備・拡張","設備一覧を開きました。");
  else if(a==="stock")showView("inventory");
});});
document.querySelectorAll(".category-tabs button").forEach(function(button){button.addEventListener("click",function(){document.querySelectorAll(".category-tabs button").forEach(function(b){b.classList.remove("selected");});button.classList.add("selected");category=button.textContent.trim();renderIngredients();});});
document.querySelectorAll(".template-list > button").forEach(function(button){button.addEventListener("click",function(){document.querySelectorAll(".template-list > button").forEach(function(b){b.classList.remove("selected");});button.classList.add("selected");const name=button.textContent.trim().replace(/^[^ ]+\s*/,"");document.getElementById("product-title").innerHTML=name==="フライドポテト"?"ストロベリーシェイク＆<br>スパイシーウェッジポテト":name+"　季節のおすすめ";});});
document.querySelectorAll("[data-choice]").forEach(function(button){button.addEventListener("click",function(){button.classList.toggle("chosen");productExtra+=button.classList.contains("chosen")?10:-10;document.getElementById("product-cost").textContent="¥"+Math.max(80,170+productExtra);document.getElementById("product-price").textContent="¥"+Math.max(280,480+productExtra*2);});});
document.querySelectorAll(".quantity-control button").forEach(function(button,index){button.addEventListener("click",function(){const span=document.querySelector(".quantity-control span");const count=Number(span.dataset.count||1);const next=Math.max(1,Math.min(5,count+(index?1:-1)));span.dataset.count=String(next);span.textContent="標準サイズ　"+next+"人前";});});
document.querySelectorAll(".district").forEach(function(button){button.addEventListener("click",function(){document.querySelectorAll(".district").forEach(function(item){item.classList.remove("selected");});button.classList.add("selected");document.getElementById("district-name").textContent="📍 "+button.dataset.district;});});
document.querySelector(".launch-store").addEventListener("click",function(){openModal("出店確認","駅前大通り区画Aに店舗を出店しますか？ 開店費用 ¥18,000,000");});
document.querySelectorAll("[data-speed]").forEach(function(button){button.addEventListener("click",function(){speed=Number(button.dataset.speed);document.querySelectorAll("[data-speed]").forEach(function(item){item.classList.toggle("selected",item===button);});toast(speed===0?"営業を一時停止しました":"営業速度を ×"+speed+" に変更しました");});});
document.getElementById("recipe-price").addEventListener("change",function(){this.value=String(Math.max(0,Number(this.value)||0));renderLayers();toast("販売価格を更新しました");});
document.getElementById("recipe-name").addEventListener("change",function(){if(!this.value.trim())this.value="新作バーガー";});
document.querySelectorAll("[data-info]").forEach(function(button){button.addEventListener("click",function(){document.querySelectorAll("[data-info]").forEach(function(b){b.classList.remove("selected");});button.classList.add("selected");const panel=document.querySelector(".product-description");if(button.dataset.info==="synergy"){panel.querySelector("b").textContent="食材の相性";panel.querySelector("p").textContent="ビーフカツとデミグラスソースの相性が良く、加古川らしい味わいを作ります。";}else if(button.dataset.info==="segments"){panel.querySelector("b").textContent="客層適性";panel.querySelector("p").textContent="地元食材と食べ応えが、ファミリー・会社員・ご当地好きに好評です。";}else{panel.querySelector("b").textContent="レシピ名";panel.querySelector("p").textContent="加古川名物「かつめし」をイメージした、ビーフカツと特製デミソースのご当地バーガー。";}});});
document.querySelectorAll(".stock-card button").forEach(function(button){button.addEventListener("click",function(){orderTotal+=Number(button.dataset.cost||1000);document.querySelector(".order-total strong").textContent="¥"+orderTotal.toLocaleString("ja-JP");toast(button.dataset.name+"を発注リストに追加しました");});});
document.querySelectorAll(".shift-grid i").forEach(function(cell){cell.addEventListener("click",function(){const values=["早","中","遅","休"];cell.textContent=values[(values.indexOf(cell.textContent)+1)%values.length];});});
document.querySelectorAll(".staff-list button").forEach(function(button){button.addEventListener("click",function(){document.querySelectorAll(".staff-list button").forEach(function(b){b.classList.remove("selected");});button.classList.add("selected");});});
document.addEventListener("keydown",function(event){if(event.key==="Escape"){if(!document.getElementById("modal").classList.contains("hidden"))closeModal();else if(!shell.classList.contains("hidden"))showView("dashboard");}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"){event.preventDefault();undo();}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="y"){event.preventDefault();redo();}if(event.key==="Backspace"&&selectedLayer>=0){event.preventDefault();removeSelected();}});
function renderStock(){
  const stock=document.getElementById("stock-grid");if(!stock)return;
  const list=[["🍞","プレーンバンズ","320個","¥46/個"],["🍔","ごまバンズ","180個","¥48/個"],["🍞","ブリオッシュバンズ","96個","¥62/個"],["🥯","全粒粉バンズ","120個","¥54/個"],["🥩","ビーフパティ（100g）","240枚","¥118/枚"],["🍗","チキンパティ","160枚","¥86/枚"],["🥩","ポークパティ","200枚","¥92/枚"],["🐟","白身魚フライ","80枚","¥108/枚"],["🧀","チェダーチーズ","400枚","¥24/枚"],["🧀","モッツァレラ","120枚","¥36/枚"],["🥬","レタス","48玉","¥98/玉"],["🍅","トマト","60個","¥72/個"]];
  stock.innerHTML="";list.forEach(function(row){const card=document.createElement("div");card.className="stock-card";card.innerHTML='<span class="stock-icon"></span><strong></strong><small>在庫 <b></b></small><div class="stock-meter"></div><small>鮮度　仕入単価 '+row[3]+'</small><button data-name="'+row[1]+'" data-cost="1500">＋ 発注</button>';card.querySelector(".stock-icon").textContent=row[0];card.querySelector("strong").textContent=row[1];card.querySelector("small b").textContent=row[2];stock.appendChild(card);});
  stock.querySelectorAll("button").forEach(function(button){button.addEventListener("click",function(){orderTotal+=Number(button.dataset.cost);document.querySelector(".order-total strong").textContent="¥"+orderTotal.toLocaleString("ja-JP");toast(button.dataset.name+"を発注リストに追加しました");});});
}
renderIngredients();renderLayers();renderStock();
setInterval(function(){if(speed===0||shell.classList.contains("hidden"))return;gameMinutes+=speed;if(gameMinutes>=22*60)gameMinutes=10*60;const h=String(Math.floor(gameMinutes/60)).padStart(2,"0"),m=String(gameMinutes%60).padStart(2,"0");const clock=document.getElementById("clock");if(clock)clock.textContent=h+":"+m;const dash=document.getElementById("dashboard-clock");if(dash)dash.textContent=h+":"+m;sales+=speed*140;const sale=document.getElementById("sales");if(sale)sale.textContent="¥"+sales.toLocaleString("ja-JP");},2000);
