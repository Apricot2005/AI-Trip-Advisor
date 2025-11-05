/* ===== AI Trip Advisor + Booking (Fake AI) ===== */

const $ = (s) => document.querySelector(s);
(function(){ const y=$("#year"); if(y) y.textContent=new Date().getFullYear(); })();

let PREFS = {};
let ITINERARY = [];
let OFFERS = [];

/* ---------- Helpers ---------- */
function toast(msg){ if (window.M?.toast) M.toast({html: msg}); else alert(msg); }
function say(id, msg, ok=true){
  const el = $(id);
  if (!el) return;
  el.textContent = msg;
  el.className = (ok ? "text-green-700" : "text-red-600");
}
function daysBetween(a, b){
  const d1 = new Date(a), d2 = new Date(b);
  const ms = d2 - d1;
  return Number.isFinite(ms) ? Math.max(1, Math.round(ms/(1000*60*60*24))) : 3;
}
function fmtMoney(n){ return `₹${Number(n||0).toLocaleString("en-IN")}`; }

/* ---------- Demo & Clear ---------- */
$("#btnDemo")?.addEventListener("click", ()=>{
  $("#dest").value = "Tokyo, Japan";
  $("#budget").value = 120000; // INR
  $("#startDate").value = "2025-12-05";
  $("#endDate").value = "2025-12-10";
  $("#travellers").value = 2;
  $("#style").value = "food, culture, light hiking, photo spots";
  $("#prefText").value = "street food, quiet temples, light hikes, avoid tourist traps, photography, night views";
  toast("Demo values added. Click ‘Use AI to Interpret Preferences’.");
});
$("#btnClear")?.addEventListener("click", ()=>{
  ["dest","budget","startDate","endDate","travellers","style","prefText",
   "bkName","bkEmail","bkPhone","bkHotel","bkFlight","bkNotes"].forEach(id=>{ const el = $("#"+id); if(el) el.value = ""; });
  $("#parsedPrefs").classList.add("hidden");
  $("#parsedPrefs").innerHTML = "";
  $("#summary").innerHTML = "";
  $("#itineraryOutput").innerHTML = "";
  $("#offersOutput").innerHTML = "";
  say("#genStatus", "");
  say("#bookStatus", "");
  PREFS = {}; ITINERARY = []; OFFERS = [];
});

/* ---------- Fake AI: parse preferences ---------- */
async function parsePreferences() {
  const txt = ($("#prefText")?.value || "").toLowerCase().trim();
  const status = $("#aiStatus");
  const box = $("#parsedPrefs");
  if (!txt) { toast("Type your preferences first."); return; }

  status.textContent = "🧠 Asking AI…";
  box.classList.add("hidden");
  await new Promise(r => setTimeout(r, 1200));

  const likes = {
    food: /food|street|cafe|restaurant|sushi|ramen|bbq|biryani|tacos/.test(txt),
    culture: /culture|museum|temple|heritage|art|history/.test(txt),
    nature: /nature|hike|hiking|park|trail|mountain|beach|lake|waterfall/.test(txt),
    shopping: /shop|shopping|market|mall|souvenir|thrift/.test(txt),
    nightlife: /nightlife|club|bar|pub|night view|rooftop/.test(txt),
    relaxing: /relax|spa|onsen|chill|slow/.test(txt),
    family: /family|kids|child|children|disney|zoo|aquarium/.test(txt),
    romantic: /romantic|honeymoon|couple|date/.test(txt),
    avoidCrowds: /avoid|crowd|tourist trap|busy|packed/.test(txt),
    photography: /photo|photograph|instagram|view|skyline|sunset|sunrise/.test(txt)
  };

  // Build structured prefs with weights
  PREFS = {
    weights: {
      food: likes.food ? 3 : 1,
      culture: likes.culture ? 3 : 1,
      nature: likes.nature ? 3 : 1,
      shopping: likes.shopping ? 2 : 1,
      nightlife: likes.nightlife ? 2 : 1,
      relaxing: likes.relaxing ? 2 : 1,
      family: likes.family ? 2 : 1,
      romantic: likes.romantic ? 2 : 1,
      photography: likes.photography ? 2 : 1
    },
    avoidCrowds: likes.avoidCrowds
  };

  // Random tiny variation for realism
  if (Math.random() < 0.2) PREFS.weights.nightlife = Math.max(1, PREFS.weights.nightlife-1);

  box.innerHTML = `<pre class="text-sm text-slate-700">${JSON.stringify(PREFS, null, 2)}</pre>`;
  box.classList.remove("hidden");
  status.textContent = "✅ Preferences understood.";
  toast("AI preferences applied");
}
$("#btnUseAI")?.addEventListener("click", parsePreferences);

/* ---------- Generate Itinerary ---------- */
function generateItinerary(){
  const dest = $("#dest")?.value?.trim();
  const budget = parseInt($("#budget")?.value || "0", 10);
  const start = $("#startDate")?.value;
  const end = $("#endDate")?.value;
  const travellers = parseInt($("#travellers")?.value || "1", 10);
  const style = $("#style")?.value?.trim();

  if (!dest) throw new Error("Enter a destination.");
  if (!start || !end) throw new Error("Enter start and end dates.");
  if (!travellers || travellers < 1) throw new Error("Travellers must be at least 1.");

  const days = daysBetween(start, end);

  // Basic budget split (mock)
  const total = budget || 100000; // default INR
  const perPerson = Math.round(total / Math.max(1, travellers));
  const perDay = Math.round(total / days);

  // Build activities based on PREFS weights
  const W = PREFS?.weights || {};
  const top = (k) => (W[k] || 1) >= 3;

  const activityPool = [
    ...(top("food") ? ["Street food crawl","Hidden ramen bar","Local market tasting"] : ["Popular eatery","Food court tour"]),
    ...(top("culture") ? ["Temple and heritage walk","Museum & art district","Traditional performance"] : ["City highlights walk"]),
    ...(top("nature") ? ["Morning hike in city park","Scenic viewpoint trail","Lakeside promenade"] : ["Riverside walk"]),
    ...(top("photography") ? ["Golden hour photo spots","Rooftop skyline pics"] : []),
    ...(top("shopping") ? ["Vintage thrift lanes","Local crafts bazaar"] : ["Mall window-shopping"]),
    ...(top("nightlife") ? ["Night market & neon lanes","Rooftop lounge"] : []),
    ...(top("relaxing") ? ["Onsen / spa hour","Slow coffee in indie cafe"] : [])
  ];

  // Avoid crowds? remove “touristy” mentions lightly
  let filteredPool = activityPool;
  if (PREFS.avoidCrowds) {
    filteredPool = activityPool.filter(x => !/popular|mall|crowd|touristy/i.test(x));
  }
  if (!filteredPool.length) filteredPool = ["Neighborhood walk","Local cafe break","Park bench chill"];

  // Build per-day plan
  ITINERARY = [];
  for (let d=1; d<=days; d++){
    const morning = pick(filteredPool);
    const afternoon = pick(filteredPool, morning);
    const evening = pick(filteredPool, morning, afternoon);
    ITINERARY.push({
      day: d,
      items: [
        { time: "09:00", activity: morning },
        { time: "14:00", activity: afternoon },
        { time: "19:30", activity: evening }
      ]
    });
  }

  // Mock offers (hotels & flights)
  OFFERS = buildOffers(dest, start, end, travellers, perPerson);

  return {
    dest, days, budget: total, perPerson, perDay, travellers, style, start, end
  };
}
function pick(pool, ...avoid){
  const choices = pool.filter(p => !avoid.includes(p));
  return choices[Math.floor(Math.random()*choices.length)] || pool[0];
}
function buildOffers(dest, start, end, travellers, perPerson){
  const airlines = ["IndiGo","Vistara","Air India","SpiceJet","Akasa"];
  const hotels = ["Neon Sky Hotel","Kumo Inn","Sakura Stay","Harbor Lights","Old Town Suites"];
  const flights = [
    { carrier: pick(airlines), code: "TW"+(100+Math.floor(Math.random()*900)), price: randRange(12000, 28000) },
    { carrier: pick(airlines), code: "TW"+(100+Math.floor(Math.random()*900)), price: randRange(15000, 32000) }
  ];
  const stays = [
    { name: pick(hotels), stars: randRange(3,5), pricePerNight: randRange(3500, 9800) },
    { name: pick(hotels), stars: randRange(3,5), pricePerNight: randRange(4500, 12000) }
  ];
  return { flights, stays };
}
function randRange(min, max){ return Math.round(min + Math.random()*(max-min)); }

/* ---------- Render ---------- */
function renderSummary(meta){
  $("#summary").innerHTML = `
    <div class="grid md:grid-cols-3 gap-3">
      <div class="result-card">
        <div class="font-bold text-slate-800">Destination</div>
        <div>${meta.dest}</div>
        <div class="text-slate-500 text-sm">${meta.start} → ${meta.end} (${meta.days} days)</div>
      </div>
      <div class="result-card">
        <div class="font-bold text-slate-800">Budget</div>
        <div>Total: <strong>${fmtMoney(meta.budget)}</strong></div>
        <div class="text-slate-500 text-sm">Per day: ${fmtMoney(meta.perDay)} • Per person: ${fmtMoney(meta.perPerson)}</div>
      </div>
      <div class="result-card">
        <div class="font-bold text-slate-800">Travellers</div>
        <div>${meta.travellers}</div>
        <div class="text-slate-500 text-sm">Style: ${meta.style || "—"}</div>
      </div>
    </div>`;
}
function renderItinerary(){
  const wrap = $("#itineraryOutput");
  wrap.innerHTML = "";
  ITINERARY.forEach(day=>{
    const card = document.createElement("div");
    card.className = "result-card";
    card.innerHTML = `<div class="font-bold text-indigo-700 mb-2">Day ${day.day}</div>`;
    day.items.forEach(it=>{
      const row = document.createElement("div");
      row.className = "flex items-start gap-3 mb-2";
      row.innerHTML = `
        <div class="px-2 py-1 rounded bg-slate-100 text-slate-700 text-sm min-w-[70px] text-center">${it.time}</div>
        <div class="flex-1">${it.activity}</div>`;
      card.appendChild(row);
    });
    wrap.appendChild(card);
  });
}
function renderOffers(){
  const wrap = $("#offersOutput");
  wrap.innerHTML = "";
  if (!OFFERS?.flights?.length && !OFFERS?.stays?.length) return;

  const fCard = document.createElement("div");
  fCard.className = "result-card";
  fCard.innerHTML = `<div class="font-bold text-slate-800 mb-2">Mock Flight Offers</div>`;
  OFFERS.flights.forEach(f=>{
    const row = document.createElement("div");
    row.className = "flex items-center justify-between border-b border-slate-200 py-2";
    row.innerHTML = `
      <div>${f.carrier} — <span class="text-slate-500">${f.code}</span></div>
      <div class="font-semibold">${fmtMoney(f.price)}</div>
      <button class="btn white black-text rounded-full border border-slate-300 pick-flight" data-flight="${f.carrier} ${f.code}">Pick</button>`;
    fCard.appendChild(row);
  });

  const hCard = document.createElement("div");
  hCard.className = "result-card mt-4";
  hCard.innerHTML = `<div class="font-bold text-slate-800 mb-2">Mock Hotel Offers</div>`;
  OFFERS.stays.forEach(h=>{
    const row = document.createElement("div");
    row.className = "flex items-center justify-between border-b border-slate-200 py-2";
    row.innerHTML = `
      <div>${h.name} <span class="text-amber-500">${"★".repeat(h.stars)}</span></div>
      <div class="font-semibold">${fmtMoney(h.pricePerNight)}/night</div>
      <button class="btn white black-text rounded-full border border-slate-300 pick-hotel" data-hotel="${h.name}">Pick</button>`;
    hCard.appendChild(row);
  });

  wrap.appendChild(fCard);
  wrap.appendChild(hCard);

  // wire pick buttons
  wrap.querySelectorAll(".pick-flight").forEach(b=>{
    b.addEventListener("click", ()=>{
      $("#bkFlight").value = b.getAttribute("data-flight");
      toast("Flight selected");
    });
  });
  wrap.querySelectorAll(".pick-hotel").forEach(b=>{
    b.addEventListener("click", ()=>{
      $("#bkHotel").value = b.getAttribute("data-hotel");
      toast("Hotel selected");
    });
  });
}

/* ---------- Export CSV ---------- */
function exportCSV(){
  if (!ITINERARY.length){ toast("Generate itinerary first."); return; }
  const rows = [["day","time","activity"]];
  ITINERARY.forEach(d => d.items.forEach(i => rows.push([d.day, i.time, i.activity])));
  const csv = rows.map(r=>r.map(x=>{
    const t = String(x??"");
    return /[",\n]/.test(t) ? `"${t.replace(/"/g,'""')}"` : t;
  }).join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "itinerary.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Booking ---------- */
function confirmBooking(){
  const name = $("#bkName")?.value?.trim();
  const email = $("#bkEmail")?.value?.trim();
  const phone = $("#bkPhone")?.value?.trim();
  if (!name || !email){ say("#bookStatus","Please provide name and email.", false); toast("Name & email required."); return; }
  if (!ITINERARY.length){ say("#bookStatus","Generate an itinerary before booking.", false); toast("Generate itinerary first."); return; }

  // Fake confirmation number
  const ref = "TW-" + Math.random().toString(36).substring(2,8).toUpperCase();
  say("#bookStatus", `✅ Booking request submitted. Ref: ${ref}`, true);
  toast(`Mock booking confirmed: ${ref}`);
}

/* ---------- Buttons ---------- */
$("#btnGenerate")?.addEventListener("click", ()=>{
  try{
    say("#genStatus","Generating itinerary…", true);
    const meta = generateItinerary();
    renderSummary(meta);
    renderItinerary();
    renderOffers();
    say("#genStatus","Done. Review itinerary and offers.", true);
    location.hash = "#itinerary";
  }catch(e){
    console.error(e);
    say("#genStatus", e.message || "Failed to generate.", false);
  }
});
$("#btnExportCSV")?.addEventListener("click", exportCSV);
$("#btnPrint")?.addEventListener("click", ()=> window.print());
$("#btnBook")?.addEventListener("click", confirmBooking);
