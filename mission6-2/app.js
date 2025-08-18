// ======================================
// 持ち物チェックリスト
// 保存キー: PACKING_COOKIE_V1
// ======================================

// ---- Cookieユーティリティ ----
const COOKIE_KEY = "PACKING_COOKIE_V1";

// name=value; max-age=秒; path=/
function setCookie(name, value, days = 180){
  try{
    const encoded = encodeURIComponent(value);
    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${encoded}; max-age=${maxAge}; path=/`;
    return true;
  }catch(e){
    console.error("cookie set failed", e);
    return false;
  }
}

function getCookie(name){
  const target = name + "=";
  const parts = document.cookie.split(";");
  for (let c of parts){
    c = c.trim();
    if (c.startsWith(target)){
      try{
        return decodeURIComponent(c.substring(target.length));
      }catch(e){
        return null;
      }
    }
  }
  return null;
}

function deleteCookie(name){
  document.cookie = `${name}=; max-age=0; path=/`;
}

// 初期データ
function defaultState(){
  return {
    scenes: ["バイト","研究室","面接","インターン"],
    items: {
      "バイト": {"財布":false,"スマホ":false,"家の鍵":false,"筆記用具":false,"メモ":false,"腕時計":false},
      "研究室": {"財布":false,"スマホ":false,"家の鍵":false,"学生証/カードキー":false,"ノートPC/AC":false,"実験ノート":false},
      "面接": {"財布":false,"スマホ":false,"家の鍵":false,"履歴書/ESコピー":false,"身分証":false,"腕時計(無音)":false},
      "インターン": {"財布":false,"スマホ":false,"家の鍵":false,"ノートPC/AC":false,"名刺(あれば)":false,"ノート・ペン":false},
    }
  };
}

// 読み書き
function loadAll(){
  const raw = getCookie(COOKIE_KEY);
  if (!raw) return defaultState();
  try{
    const parsed = JSON.parse(raw);
    // 期待形か軽く検証
    if (!parsed.scenes || !parsed.items) return defaultState();
    return parsed;
  }catch{
    return defaultState();
  }
}

function saveAll(state){
  const json = JSON.stringify(state);
  // cookieサイズが大きすぎる場合の簡易チェック（>4000バイト目安）
  if (json.length > 3800){
    alert("データが大きすぎてCookieに保存できない可能性があります。\nアイテムやシーンを少し減らしてください。");
  }
  const ok = setCookie(COOKIE_KEY, json, 180);
  if (!ok){
    alert("Cookieの保存に失敗しました（サイズ限界の可能性）。");
  }
}

// ---- stateとUI参照 ----
const state = loadAll();

const sceneSel = document.getElementById("scene");
const listEl   = document.getElementById("list");
const addInput = document.getElementById("addInput");

// ---- シーン選択肢 ----
function refreshSceneOptions(selectName){
  sceneSel.innerHTML = "";
  state.scenes.forEach(name=>{
    const opt = document.createElement("option");
    opt.value = name; opt.textContent = name;
    sceneSel.appendChild(opt);
  });
  if (selectName && state.scenes.includes(selectName)){
    sceneSel.value = selectName;
  } else if (state.scenes.length){
    sceneSel.value = state.scenes[0];
  }
}

// ---- リスト描画（DOM追加/削除あり）----
function renderList(){
  const scene = sceneSel.value;
  const items = state.items[scene] || {};
  listEl.innerHTML = "";

  const names = Object.keys(items);
  for (let i=0; i<names.length; i++){
    const name = names[i];
    const li = document.createElement("li");

    // チェックボックス
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.checked = !!items[name];
    chk.addEventListener("change", ()=>{
      state.items[scene][name] = chk.checked;
      saveAll(state); // クリックで保存（動的ギミック＋保存）
    });

    // アイテム名
    const label = document.createElement("span");
    label.className = "name";
    label.textContent = name;

    // 削除ボタン（DOM削除）
    const del = document.createElement("button");
    del.textContent = "削除";
    del.className = "danger";
    del.addEventListener("click", ()=>{
      if (confirm(`「${name}」を削除しますか？`)){
        delete state.items[scene][name];
        saveAll(state);
        // DOMから<li>を削除
        li.remove();
      }
    });

    li.appendChild(chk);
    li.appendChild(label);
    li.appendChild(del);
    listEl.appendChild(li);
  }
}

// ---- シーン操作（クリックで動くギミック）----
document.getElementById("sceneAdd").addEventListener("click", ()=>{
  const name = prompt("追加するシーン名を入力");
  if (!name) return;
  if (state.scenes.includes(name)){
    alert("同名のシーンが存在します"); return;
  }
  state.scenes.push(name);
  state.items[name] = {"財布":false,"スマホ":false,"家の鍵":false}; // 初期
  saveAll(state);
  refreshSceneOptions(name);
  renderList();
});

document.getElementById("sceneRename").addEventListener("click", ()=>{
  const oldName = sceneSel.value;
  const newName = prompt("新しい名称を入力", oldName);
  if (!newName || newName === oldName) return;
  if (state.scenes.includes(newName)){
    alert("同名のシーンが存在します"); return;
  }
  const idx = state.scenes.indexOf(oldName);
  state.scenes[idx] = newName;
  state.items[newName] = state.items[oldName];
  delete state.items[oldName];
  saveAll(state);
  refreshSceneOptions(newName);
  renderList();
});

document.getElementById("sceneDelete").addEventListener("click", ()=>{
  const name = sceneSel.value;
  if (!confirm(`シーン「${name}」を削除します。元に戻せません。`)) return;
  state.scenes = state.scenes.filter(s => s !== name);
  delete state.items[name];
  saveAll(state);
  refreshSceneOptions();
  renderList();
});

sceneSel.addEventListener("change", renderList);

// ---- アイテム操作（追加/全ON/OFF）----
document.getElementById("addItem").addEventListener("click", ()=>{
  const scene = sceneSel.value;
  const val = addInput.value.trim();
  if (!val) return;
  state.items[scene] = state.items[scene] || {};
  if (state.items[scene][val] !== undefined){
    alert("同名のアイテムがあります"); return;
  }
  state.items[scene][val] = false;
  saveAll(state);

  // DOMに<li>を追加（追加したものだけ差分で）
  const li = document.createElement("li");
  const chk = document.createElement("input");
  chk.type = "checkbox";
  chk.checked = false;
  chk.addEventListener("change", ()=>{
    state.items[scene][val] = chk.checked;
    saveAll(state);
  });
  const label = document.createElement("span");
  label.className = "name";
  label.textContent = val;

  const del = document.createElement("button");
  del.textContent = "削除";
  del.className = "danger";
  del.addEventListener("click", ()=>{
    if (confirm(`「${val}」を削除しますか？`)){
      delete state.items[scene][val];
      saveAll(state);
      li.remove();
    }
  });

  li.appendChild(chk);
  li.appendChild(label);
  li.appendChild(del);
  listEl.appendChild(li);

  addInput.value = "";
});

document.getElementById("checkAll").addEventListener("click", ()=>{
  const scene = sceneSel.value;
  const items = state.items[scene] || {};
  for (const k in items){ items[k] = true; } // forで一括更新
  saveAll(state);
  renderList(); // DOM再描画
});

document.getElementById("uncheckAll").addEventListener("click", ()=>{
  const scene = sceneSel.value;
  const items = state.items[scene] || {};
  for (const k in items){ items[k] = false; }
  saveAll(state);
  renderList();
});

// ---- 印刷 / 全削除 ----
document.getElementById("print").addEventListener("click", ()=> window.print());

document.getElementById("clearAll").addEventListener("click", ()=>{
  if (!confirm("保存データ（Cookie）をすべて削除します。よろしいですか？")) return;
  deleteCookie(COOKIE_KEY);
  // 初期化
  const fresh = defaultState();
  state.scenes = fresh.scenes;
  state.items  = fresh.items;
  saveAll(state);
  refreshSceneOptions();
  renderList();
});

// ---- 初期化 ----
(function init(){
  refreshSceneOptions();
  renderList();
})();
