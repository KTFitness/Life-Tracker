(() => {
  // tracker-source.tsx
  var React = window.React;
  var { useState, useEffect, useCallback, useRef } = window.React;
  var { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } = window.Recharts;
  var COLORS = {
    bg: "#FAF6EE",
    card: "#FFFFFF",
    ink: "#2B2A28",
    inkSoft: "#6B6459",
    green: "#3E5641",
    greenSoft: "#EAF0EA",
    clay: "#B9714B",
    claySoft: "#F5E7DE",
    gold: "#C9A961",
    olive: "#6E7F4E",
    slate: "#5B7C8C",
    plum: "#6B5B7A",
    line: "#E7E0D2",
    danger: "#A0453A"
  };
  var POOL_CATEGORIES = [
    { key: "beauty", label: "Beauty & Hair", color: "plum" },
    { key: "cleaning", label: "Cleaning", color: "clay" },
    { key: "finances", label: "Finances", color: "slate" },
    { key: "life", label: "General life", color: "green" },
    { key: "food", label: "Grocery Shopping", color: "olive" },
    { key: "dogs", label: "Holly & Ruby", color: "slate" },
    { key: "plants", label: "Plants", color: "green" },
    { key: "sewing", label: "Sewing", color: "clay" },
    { key: "purchases", label: "To Purchase", color: "plum" },
    { key: "tracker", label: "Tracker", color: "gold" },
    { key: "travel", label: "Travel ideas", color: "olive" },
    { key: "legal", label: "Wills/Legal", color: "slate" }
  ];
  function categoryOf(p) {
    return p.category || (p.id.startsWith("sew-") ? "sewing" : p.id.startsWith("life-") ? "life" : "other");
  }
  function poolCategoryLabel(p) {
    const cat = POOL_CATEGORIES.find((c) => c.key === categoryOf(p));
    return cat ? cat.label : "Uncategorised";
  }
  var TIME_BLOCK_CATEGORIES = [
    { key: "claude", label: "Claude / tracker", color: "#5C6B73" },
    { key: "day_planning", label: "Day planning", color: "#6C7A89" },
    { key: "dogs", label: "Dog care", color: "#5B7C8C" },
    { key: "dog_health_research", label: "Dog health research", color: "#6E8B8C" },
    { key: "driving", label: "Driving", color: "#7D8570" },
    { key: "exercise", label: "Exercise", color: "#6E7F4E" },
    { key: "admin_finance", label: "Finance admin", color: "#2E5266" },
    { key: "cleaning", label: "House cleaning", color: "#8A7B6C" },
    { key: "laundry", label: "Laundry", color: "#7FA3A8" },
    { key: "admin_life", label: "Life admin", color: "#52606D" },
    { key: "meal_planning", label: "Meal planning", color: "#8B9E6B" },
    { key: "meal_prep", label: "Meal prep", color: "#B08D57" },
    { key: "meals", label: "Meals", color: "#C9A961" },
    { key: "medical", label: "Medical appointment", color: "#A0453A" },
    { key: "my_health_research", label: "My health research", color: "#7A6C8C" },
    { key: "online_shopping", label: "Online shopping", color: "#B0824A" },
    { key: "other", label: "Other / custom", color: "#6B6459" },
    { key: "purchase_research", label: "Purchase research", color: "#9C6644" },
    { key: "read", label: "Reading", color: "#6B5B7A" },
    { key: "screen", label: "Screen time", color: "#B9714B" },
    { key: "sewing_tb", label: "Sewing", color: "#A63A50" },
    { key: "shopping", label: "Shopping", color: "#9C6644" },
    { key: "skincare", label: "Shower & skincare", color: "#C88EA7" },
    { key: "sleep", label: "Sleep", color: "#8B8680" },
    { key: "sleep_hygiene", label: "Sleep hygiene", color: "#9B8FA6" },
    { key: "social", label: "Social", color: "#D9A05B" },
    { key: "todo_general", label: "To-do list items", color: "#8C7A6B" },
    { key: "travel_planning", label: "Travel planning", color: "#4E8098" },
    { key: "unaccounted", label: "Unaccounted time", color: "#9B9B93" },
    { key: "unproductive", label: "Unproductive time", color: "#B5A28C" },
    { key: "vet", label: "Vet appointment", color: "#C1666B" },
    { key: "wake", label: "Wake", color: "#E0C097" },
    { key: "walk", label: "Walk", color: "#3E5641" }
  ];
  function timeBlockCategoryOf(key) {
    return TIME_BLOCK_CATEGORIES.find((c) => c.key === key) || null;
  }
  function generateHourMarks(dayStart, dayEnd) {
    const marks = [];
    let h = parseInt((dayStart || "06:00").split(":")[0], 10);
    const endH = parseInt((dayEnd || "22:00").split(":")[0], 10);
    let guard = 0;
    while (h < endH && guard < 48) {
      marks.push(`${String(h).padStart(2, "0")}:00`);
      h++;
      guard++;
    }
    return marks;
  }
  function getSlotsForHour(hourMark, splitLevel) {
    const h = hourMark.slice(0, 2);
    if (splitLevel === 4) return [0, 15, 30, 45].map((m) => `${h}:${String(m).padStart(2, "0")}`);
    if (splitLevel === 2) return [0, 30].map((m) => `${h}:${String(m).padStart(2, "0")}`);
    return [`${h}:00`];
  }
  function minimalSplitForTime(timeStr) {
    const mins = parseInt(timeStr.slice(3), 10);
    if (mins === 0) return 1;
    if (mins === 30) return 2;
    return 4;
  }
  function computeHourSplit(hourMark, dayEntry, morningTemplate, eveningTemplate, calendarBlocks) {
    const explicit = dayEntry && dayEntry.hourSplits && dayEntry.hourSplits[hourMark];
    if (explicit) return explicit;
    const hourPrefix = hourMark.slice(0, 2) + ":";
    let needed = 1;
    const consider = (timeStr) => {
      if (!timeStr || !timeStr.startsWith(hourPrefix)) return;
      needed = Math.max(needed, minimalSplitForTime(timeStr));
    };
    Object.keys(dayEntry && dayEntry.planned || {}).forEach(consider);
    Object.keys(dayEntry && dayEntry.actual || {}).forEach(consider);
    [...morningTemplate || [], ...eveningTemplate || []].forEach((t) => consider(t.time));
    (calendarBlocks || []).forEach((c) => consider(c.time));
    return needed;
  }
  function apptSortKey(text) {
    const m = /^(\d{2}:\d{2})/.exec(text || "");
    return m ? m[1] : "00:00";
  }
  function calendarEventsForDate(dateStr, todos) {
    const results = [];
    (todos || []).filter((t) => t.date === dateStr && (t.source === "calendar" || t.source === "calendar-live")).forEach((t) => {
      const text = t.text || "";
      const rangeMatch = /^(\d{2}:\d{2})-(\d{2}:\d{2}) — (.*)$/.exec(text);
      if (rangeMatch) {
        const [, start, end, title] = rangeMatch;
        const [sh, sm] = start.split(":").map(Number);
        const [eh, em] = end.split(":").map(Number);
        let curMin = sh * 60 + sm;
        const endMin = eh * 60 + em;
        let guard = 0;
        while (curMin < endMin && guard < 96) {
          const hourStartMin = Math.floor(curMin / 60) * 60;
          const hourEndMin = hourStartMin + 60;
          const segmentEnd = Math.min(endMin, hourEndMin);
          if (curMin === hourStartMin && segmentEnd === hourEndMin) {
            results.push({ time: `${String(Math.floor(curMin / 60)).padStart(2, "0")}:00`, title });
            curMin = hourEndMin;
          } else {
            let stepMin = curMin;
            while (stepMin < segmentEnd && guard < 96) {
              results.push({ time: `${String(Math.floor(stepMin / 60)).padStart(2, "0")}:${String(stepMin % 60).padStart(2, "0")}`, title });
              stepMin += 15;
              guard++;
            }
            curMin = segmentEnd;
          }
          guard++;
        }
        return;
      }
      const singleMatch = /^(\d{2}:\d{2}) — (.*)$/.exec(text);
      if (singleMatch) results.push({ time: singleMatch[1], title: singleMatch[2] });
    });
    return results;
  }
  function getEffectivePlanned(dayEntry, morningTemplate, eveningTemplate, calendarBlocks) {
    const planned = {};
    [...morningTemplate || [], ...eveningTemplate || []].forEach((t) => {
      planned[t.time] = { category: t.category, label: t.label || "" };
    });
    (calendarBlocks || []).forEach((c) => {
      planned[c.time] = { category: "other", label: c.title };
    });
    Object.entries(dayEntry && dayEntry.planned || {}).forEach(([time, block]) => {
      planned[time] = block;
    });
    return planned;
  }
  function timeBlockDisplayLabel(block) {
    if (!block) return null;
    if (block.category === "other" && block.label) return block.label;
    const cat = timeBlockCategoryOf(block.category);
    return block.label || (cat ? cat.label : null);
  }
  function blocksMatch(a, b) {
    if (!a || !b || !a.category || !b.category) return false;
    if (a.category !== b.category) return false;
    if (a.category === "other") return (a.label || "").trim().toLowerCase() === (b.label || "").trim().toLowerCase();
    return true;
  }
  function generateScheduleSummaryText(dateISO, plannedMap, actualMap, notes, slots) {
    let text = `Schedule for ${dateISO}

`;
    text += "Time    Planned                        Actual\n";
    text += "----    -------                        ------\n";
    slots.forEach((t) => {
      const pLabel = timeBlockDisplayLabel(plannedMap[t]) || "\u2014";
      const aLabel = timeBlockDisplayLabel(actualMap[t]) || "\u2014";
      text += `${t}   ${pLabel.padEnd(30)} ${aLabel}
`;
    });
    text += `
Notes: ${notes || "(none)"}`;
    return text;
  }
  var ZIIP_PLAN = /* @__PURE__ */ (() => {
    const cycle = [
      { t: [["Glow Renewal", 10], ["Tone Balancer", 4]] },
      // day1
      { rest: true },
      { t: [["Barrier Boost", 6], ["Eyes", 2], ["Glow Renewal", 10]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Barrier Boost", 6], ["Eyes", 2], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Glow Renewal", 10]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Barrier Boost", 6], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Pigmentation", 1]] },
      { rest: true },
      { t: [["Barrier Boost", 6], ["Pigmentation", 1]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Barrier Boost", 6], ["Calm", 1]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Tone Balancer", 4]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Pigmentation", 1]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Pigmentation", 1]] },
      { rest: true },
      { t: [["Glow Renewal", 10], ["Eyes", 2], ["Tone Balancer", 4]] },
      { t: [["Glow Renewal", 10], ["Eyes", 2], ["Tone Balancer", 4]] }
    ];
    return cycle;
  })();
  var WEEKLY_SKIN_DEFAULT = {
    1: {
      // Monday
      label: "Monday \u2014 Vit C / Retinoid",
      am: [
        { id: "cleanse", label: "Cleanser", options: ["CeraVe Hydrating", "Sulwhasoo Gentle", "Elemis Marine", "Korres Probiotic Foaming Cleansing Wash"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "vitc", label: "Vitamin C", options: ["La Roche-Posay Pure Vitamin C10", "SkinCeuticals C E Ferulic", "Mario Badescu Vitamin C Serum", "Lanc\xF4me R\xE9nergie H.C.F. Triple Serum"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "serums", label: "Serums (layer)", options: ["Azelaic + NIOD SDSM Mist + Elemis Future Restore"] },
        { id: "eye", label: "Eye", options: ["Eye Environ Youth EssentiA Eye", "Viviology Retinal Eye Cipher", "The Anomaly", "Allies of Skin Peptides & Omegas Firming Eye Cream", "RoC Retinol Correxion Eye"] },
        { id: "moist", label: "Moisturiser", options: ["Mix", "Embryolisse Lait-Cr\xE8me", "Elemis Marine Cream", "Elemis Morning Matrix", "Mecca Morphosis Gel Cream", "Origins Ginzing", "Summer Fridays Cloud Dew", "Malin+Goetz Vitamin E Moisturizer"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["NIOD Neck Elasticity Catalyst + Elemis Neck & D\xE9collet\xE9 Balm (over NEC)"] }
      ],
      pm: [
        { id: "cleanse1", label: "1st Cleanse", options: ["Emma Lewisham Oil"] },
        { id: "cleanse2", label: "2nd Cleanse", options: ["Sulwhasoo Gentle", "Elemis Marine"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "retinoid", label: "Retinoid", options: ["Retrieve Tretinoin 0.05%"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "barrier", label: "Barrier support", options: ["Cicaplast B5 Serum", "Cicaplast B5 Balm (if skin is tender)", "Emma Lewisham Supernatural Vitale Face Elixir (*on very dry nights, use over moisturiser as a seal)", "Emma Lewisham Supernatural Face Oil"] },
        { id: "moist", label: "Moisturiser", options: ["Elemis Overnight Matrix", "Youth to the People Adaptogen Deep Moisture Cream"] },
        { id: "eye", label: "Eye", options: ["LRP Toleriane Dermallergo Eye", "Emma Lewisham Eye Cream"] },
        { id: "neck", label: "Neck/Chest Serum (daily)", options: ["NIOD Neck Elasticity Catalyst"] }
      ]
    },
    2: {
      // Tuesday
      label: "Tuesday \u2014 Exfoliating masque / Treatment serum",
      am: [
        { id: "active_cleanse", label: "Active cleanser", options: ["Elemis Dynamic Resurfacing", "Elemis Glow Boost Exfoliator"] },
        { id: "masque", label: "Clay/exfoliating masque (after cleanse/before FCAS) + hair mask", options: ["Kiehl's Rare Earth", "NIOD Flavanone Mud", "+ Moisturising Hair Mask"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "niacinamide", label: "Niacinamide", options: ["La Roche-Posay Niacinamide 10", "Paula's Choice Niacinamide"] },
        { id: "eye", label: "Eye", options: ["as Monday"] },
        { id: "moist", label: "Moisturiser", options: ["as Monday"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as Monday"] }
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "treatment", label: "Treatment serum", options: ["Naturium Tranexamic Topical Acid 5%"] },
        { id: "hydrator", label: "Hydrator", options: ["SNAIL"] },
        { id: "repair", label: "Repair serum", options: ["Copper Peptides"] },
        { id: "moist", label: "Moisturiser", options: ["Sulwhasoo Overnight Mask"] },
        { id: "eye", label: "Eye", options: ["Elemis Eye Revive Mask"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    },
    3: {
      // Wednesday
      label: "Wednesday \u2014 Vit C / Retinoid (alt)",
      am: [
        // ⚠ Source document had two overlapping text boxes for this day —
        // Kirsty flagged it as unclear. Best reading below; check/edit via the
        // Skin page editor.
        { id: "cleanse", label: "Cleanser [unverified \u2014 overlapping text in source]", options: ["CeraVe Hydrating", "Sulwhasoo Gentle", "Elemis Marine"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "vitc", label: "Vitamin C [unverified]", options: ["La Roche-Posay Pure Vitamin C10", "SkinCeuticals C E Ferulic", "Mario Badescu Vitamin C Serum", "Lanc\xF4me R\xE9nergie H.C.F. Triple Serum"] },
        { id: "hydrator", label: "Hydrator [unverified]", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "serums", label: "Serums (layer) [unverified]", options: ["Emma Lewisham Reset + NIOD SDSM Mist"] },
        { id: "repair", label: "Repair serum [unverified]", options: ["Copper Peptides"] },
        { id: "mask", label: "Hydrating/soothing mask (optional, after FCAS) [unverified]", options: ["Aesop Blue Chamomile", "Go-To Repair Shop"] },
        { id: "eye", label: "Eye", options: ["as Monday"] },
        { id: "moist", label: "Moisturiser", options: ["as Monday"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as Monday"] }
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "retinoid", label: "Retinoid (alt)", options: ["Go-To Very Amazing Retinal", "Dermalogica Dynamic Skin Retinol Serum", "Eve Lom Repair Retinol Serum", "Verso Night Cream (Retinol 8)", "BareMinerals Ageless Phyto Retinol Cream", "Skinstitut Expert Reveal Retinol Face Oil"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "barrier", label: "Barrier", options: ["Cicaplast B5 Serum + Cicaplast B5 Balm"] },
        { id: "moist", label: "Moisturiser", options: ["Elemis Overnight Matrix", "Youth to the People Adaptogen Deep Moisture Cream"] },
        { id: "eye", label: "Eye", options: ["LRP Toleriane Dermallergo Eye", "Emma Lewisham Eye Cream"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    },
    4: {
      // Thursday
      label: "Thursday \u2014 EXFOLIATION night",
      am: [
        { id: "cleanse", label: "Cleanser", options: ["CeraVe Hydrating", "Sulwhasoo Gentle", "Elemis Marine"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "niacinamide", label: "Niacinamide", options: ["La Roche-Posay Niacinamide 10", "Paula's Choice Niacinamide"] },
        { id: "serums", label: "Serums (layer)", options: ["Emma Lewisham Reset + NIOD SDSM Mist"] },
        { id: "repair", label: "Repair serum", options: ["Copper Peptides"] },
        { id: "eye", label: "Eye", options: ["as Monday"] },
        { id: "moist", label: "Moisturiser", options: ["as Monday"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as Monday"] }
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "exfoliant", label: "Exfoliant / peel \u2014 tonight's the night", options: ["Dr Dennis Gross Peel", "Alpha-H Liquid Gold", "Riversol Glycolic Peel", "T.O. AHA/BHA Peel", "Elemis Glow Boost Exfoliator", "Elemis Face Exfoliant", "Aesop Exfoliant Paste", "Go-To Glow Exfoliant", "Clarins Peeling Beaut\xE9 \xC9clair"] },
        { id: "step1", label: "Next Step", options: ["Sulwhasoo FCAS"] },
        { id: "hydrator", label: "Hydrator", options: ["SNAIL"] },
        { id: "barrier", label: "Barrier", options: ["Cicaplast B5 Serum + Cicaplast B5 Balm (if skin is tender)", "Emma Lewisham Supernatural Vitale Face Elixir", "Emma Lewisham Supernatural Face Oil"] },
        { id: "moist", label: "Moisturiser", options: ["Elemis Overnight Matrix"] },
        { id: "eye", label: "Eye", options: ["LRP Toleriane Dermallergo Eye", "Emma Lewisham Eye Cream"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    },
    5: {
      // Friday
      label: "Friday \u2014 Vit C / Retinoid",
      am: [
        { id: "active_cleanse", label: "Active cleanser", options: ["Elemis Dynamic Resurfacing", "Elemis Glow Boost Exfoliator"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "vitc", label: "Vitamin C", options: ["La Roche-Posay Pure Vitamin C10", "SkinCeuticals C E Ferulic", "Mario Badescu Vitamin C Serum"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "serums", label: "Serums (layer)", options: ["Perricone MD Face Firming Serum", "Azelaic + NIOD SDSM"] },
        { id: "eye", label: "Eye", options: ["as Monday"] },
        { id: "moist", label: "Moisturiser", options: ["as Monday"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as Monday"] }
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "retinoid", label: "Retinoid", options: ["Retrieve Tretinoin 0.05%"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "barrier", label: "Barrier support", options: ["Cicaplast B5 Serum", "Cicaplast B5 Balm (if skin is tender)", "Emma Lewisham Supernatural Vitale Face Elixir", "Emma Lewisham Supernatural Face Oil"] },
        { id: "moist", label: "Moisturiser", options: ["Elemis Overnight Matrix", "Youth to the People Adaptogen Deep Moisture Cream"] },
        { id: "eye", label: "Eye", options: ["LRP Toleriane Dermallergo Eye", "Emma Lewisham Eye Cream"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    },
    6: {
      // Saturday
      label: "Saturday \u2014 Clay masque / Sheet mask",
      am: [
        // ⚠ Source document had overlapping text boxes for this day too —
        // this reading looked internally consistent, but worth a check.
        { id: "masque", label: "Clay/exfoliating masque [check]", options: ["Kiehl's Rare Earth", "Go-To The Removalist", "NIOD Flavanone Mud"] },
        { id: "cleanse", label: "Cleanser", options: ["CeraVe Hydrating", "Sulwhasoo Gentle", "Elemis Marine"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "sheetmask", label: "Sheet mask / eye mask-patches", options: ["111Skin", "Black Pearl", "Collagen Eye", "Wrinkles Schminkles"] },
        { id: "vitc", label: "Vitamin C", options: ["La Roche-Posay Pure Vitamin C10", "SkinCeuticals C E Ferulic"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "serums", label: "Serums (layer)", options: ["Emma Lewisham Reset + NIOD SDSM Mist"] },
        { id: "eye", label: "Eye", options: ["as above"] },
        { id: "moist", label: "Moisturiser", options: ["As above"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["As above"] }
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "tranexamic", label: "Tranexamic acid", options: ["Naturium Tranexamic Topical Acid 5%"] },
        { id: "repair", label: "Repair", options: ["Allies of Skin Peptides", "NIOD Copper Amino"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist + SNAIL"] },
        { id: "moist", label: "Moisturiser", options: ["Sulwhasoo Overnight Mask"] },
        { id: "oil", label: "Oil", options: ["Emma Lewisham Supernatural Face Oil"] },
        { id: "eye", label: "Eye", options: ["Elemis Eye Revive Mask"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    },
    0: {
      // Sunday
      label: "Sunday \u2014 Active cleanse / Tranexamic",
      am: [
        { id: "active_cleanse", label: "Active cleanser", options: ["Elemis Dynamic Resurfacing", "Elemis Glow Boost Exfoliator"] },
        { id: "step1", label: "1st Step", options: ["SK-II", "Mishka First Essence"] },
        { id: "mask", label: "Hydrating/soothing mask (after FCAS)", options: ["Aesop Blue Chamomile", "Go-To Repair Shop"] },
        { id: "hydrator", label: "Hydrator", options: ["SNAIL"] },
        { id: "serums", label: "Serums (layer)", options: ["Emma Lewisham Reset + NIOD SDSM Mist"] },
        { id: "repair", label: "Repair serum", options: ["Copper Peptides"] },
        { id: "eye", label: "Eye", options: ["as above"] },
        { id: "moist", label: "Moisturiser", options: ["As above"] }
        // Neck/Chest Serum isn't listed for Sunday AM in the source — not
        // added here rather than guessed; add it via the editor if it should be there.
      ],
      pm: [
        { id: "cleanse", label: "1st + 2nd Cleanse", options: ["as above"] },
        { id: "step1", label: "1st Step", options: ["Sulwhasoo FCAS"] },
        { id: "tranexamic", label: "Tranexamic acid", options: ["Naturium Tranexamic Topical Acid 5%"] },
        { id: "hydrator", label: "Hydrator", options: ["Hyaluronic Acid + NIOD SDSM Mist"] },
        { id: "repair", label: "Repair serum", options: ["Copper Peptides"] },
        { id: "moist", label: "Moisturiser", options: ["Sulwhasoo Overnight Mask"] },
        { id: "oil", label: "Oil", options: ["Emma Lewisham Supernatural Face Oil"] },
        { id: "eye", label: "Eye", options: ["Elemis Eye Revive Mask"] },
        { id: "neck", label: "Neck/Chest Serum", options: ["as above"] }
      ]
    }
  };
  var IRON_DAYS = {
    1: { title: "Leg Workout \u2014 Dumbbell Leg Day", exercises: ["Suitcase Squat", "Static Lunge", "Romanian Deadlift", "Rear Step Lunge", "Pause at Bottom Goblet Squat", "Lateral Lunge", "Finisher: 1/2 Rep Goblet Squat", "Full Range Goblet Squat", "Body Weight Squat", "1/2 Rep Body Weight Squat"] },
    2: { title: "Upper Body \u2014 Shoulders, Back & Chest", exercises: ["Chest Press", "Chest Flys", "Alternating Renegade Rows", "Pullovers", "Shoulder Press (Goal Post)", "Bent Over Rear Delt Flys", "Lateral Raise", "Finisher: Alternating Frontal Raise", "Frontal Raise"] },
    3: { title: "Glute Workout \u2014 Dumbbell Lower Body", exercises: ["Banded Hip Thrust (Pause at Top)", "Hip Thrust (Pause at Top)", "Staggered Hip Thrust", "Sumo Deadlift Squat (Pause at Bottom)", "Bulgarian Lunge"] },
    4: { title: "Full Body \u2014 Dumbbell Circuits", exercises: ["Double Arm Bent Over Row", "Static/Stationary Lunge", "Romanian Deadlift (RDL)", "Chest Press", "Push Press", "Heel Elevated Squat", "Rear Step Lunge", "Finisher: Alternating Reverse Lunges"] },
    5: { title: "Arms & Abs \u2014 Biceps & Triceps", exercises: ["Palms Up Bicep Curl", "Diamond Press", "Wide Bicep Curls", "Tricep Press", "Skull Crushers", "Hammer Curls", "Straight Leg Reverse Crunch", "Alternating Rotational Curls"] },
    6: { title: "Quad Workout \u2014 Dumbbell Leg Day", exercises: [["Closer Stance Lunge", "B", 17], ["Heel Elevated Squats", "B", 17], ["Heel Elevated Squat \u2013 Slow Eccentric", "B", 17], ["Bulgarian Lunge", "DB", 7.5], ["Close Stance Bulgarian Lunge", "DB", 7.5], ["Goblet Squat", "DB", 12.5]] },
    7: { title: "Shoulders & Triceps", exercises: [["Shoulder Press", "DB", "2x3.5"], ["Arnold Press", "DB", "2x3.5"], ["Face Pulls", "DB", "2x5"], ["Alternating Lateral Raises", "DB", "2x3.5"], ["Upright Rows", "B", 17.5], ["Tate Press", "DB", "2x6"], ["Skull Crushers", "DB", "2x6"], ["Overhead Extension", "DB", "2x4"], ["Lateral Raise", "DB", "2x3.5"], ["Lateral Raise Partials", "DB", "2x3.5"]] },
    8: { title: "Glutes & Hamstrings \u2014 Hip Thrusts & RDLs", exercises: [["Romanian Deadlift (RDL)", "B", 17.5], ["Banded Hip Thrusts \u2013 Slow", "DB", 15], ["Paused at Top Hip Thrusts", "DB", 15], ["1.5 Rep Hip Thrusts", "DB", 15], ["Hamstring Hip Thrusts", "DB", 7.5], ["Staggered RDL", "DB", "2x6"], ["Lunge to Staggered RDL", "DB", "2x6"], ["Single Leg Hamstring Lift", "DB", "1x5"], ["Weighted Hamstring Thrust", "DB", "1x15"]] },
    9: { title: "Full Body \u2014 Dumbbell Cardio", exercises: [["Bent Over Rows", "B", 17.5], ["Squat Press", "DB", "2x7.5"], ["High Squats", "B", 17.5], ["Chest Press", "B", 17.5], ["Static Lunge", "DB", "2x7.5"], ["Single Arm Shoulder Press", "DB", "1x5"], ["Lateral Lunge", "DB", 12.5], ["1/2 rep squats", "B", 17.5], ["Push Press", "DB", "2x7.5"], ["Squat to Press", "DB", "2x7.5"]] },
    10: { title: "Back & Biceps \u2014 Rows & Curls", exercises: [["Single Arm Rows", "DB", "1x10"], ["Pullovers", "DB", "2x7"], ["Single Arm Supine Row", "DB", "1x8"], ["Hammer Curl", "DB", "2x6"], ["X Body Curl", "DB", "2x6"], ["Wide Curl", "DB", "2x6"], ["Supine Row", "DB", "2x7"], ["Palm Up Curls", "DB", "2x6"]] },
    11: { title: "Dumbbell Leg Workout \u2014 Calves Included", exercises: [["Paused Goblet Squat", "DB", "1x10"], ["Front Foot Elevated Lunge", "DB", "2x7.5"], ["Pause Lunge (static)", "DB", "2x7.5"], ["Rear Step Lunge", "DB", "2x7.5"], ["Rear Step \u2192 Forward Lean Lunge", "DB", "2x7.5"], ["Rear Step \u2192 Full Lunge sequence", "DB", "2x7.5"], ["Curtsy Lunge", "DB", "2x7.5"], ["Static Curtsy Lunge", "DB", "2x7.5"]] },
    12: { title: "Upper Body \u2014 Chest & Triceps", exercises: [["Chest Press", "DB", "1x18"], ["Diamond Press", "DB", "2x7.5"], ["Flyes", "DB", "2x7.5"], ["Tricep Press", "DB", "2x7.5"], ["Skullcrushers", "DB", "2x7.5"], ["Dips", "", ""], ["Wide/Regular/Tricep Push-ups", "DB", "2x7"]] },
    13: { title: "Posterior Chain \u2014 Glutes, Hamstrings & Back", exercises: [["Renegade Rows", "DB", "2x7.5"], ["Rotational Row", "DB", "2x7.5"], ["Deadstop Row", "DB", "2x7.5"], ["Pullover", "B", "1x15"], ["RDL (slow eccentric)", "B", "1x15"], ["RDL (pause at bottom)", "B", "1x15"], ["Staggered RDL & 1.5 rep", "DB", "1x7"], ["Sumo Deadlift Squat", "B", "1x15"], ["Hip Thrusts", "DB", "1x15"], ["Sumo Squat", "B", "1x15"]] },
    14: { title: "Unilateral Training \u2014 Full Body", exercises: [["Alternating Chest Press", "DB", "2x7.5"], ["Static Lunge", "DB", "2x7.5"], ["Alternating Rear Step Lunges", "DB", "2x7.5"], ["Single Arm Renegade Row", "DB", "2x5"], ["Bulgarian Lunge", "DB", "2x7.5"], ["Forward Lean Lunge", "DB", "2x7.5"], ["Single Side Arnold Press", "DB", "1x5"], ["Clean to Single Side Arnold Press", "DB", "1x5"], ["Squat to Lunge", "DB", "2x7.5"], ["Bodyweight Squat to Lunge", "DB", "2x7.5"], ["\xBD-rep Bulgarian Lunges", "DB", "2x7.5"], ["Uneven Push-ups", "", ""]] },
    15: { title: "Shoulders \u2014 Compound & Isolation", exercises: [["Shoulder Press", "DB", "2x5"], ["Frontal Raise", "DB", "2x5"], ["Rear Delt Fly", "DB", "2x5"], ["Lateral Raise", "DB", "2x5"], ["Hammer Frontal Raise", "DB", "2x5"], ["Rear Delt Partial Raises", "DB", "2x5"], ["Lateral Partials", "DB", "2x5"], ["Arc Raise", "DB", "2x5"], ["Lateral-Frontal-Clean to Press combo", "DB", "2x5"]] },
    16: { title: "Hamstrings \u2014 Hip Extension & Flexion", exercises: [["Slow Eccentric RDL", "B", 17.5], ["Paused RDL", "B", 17.5], ["Normal Tempo RDL", "B", 17.5], ["Slow Staggered RDL", "B", 17.5], ["1.5 Rep Staggered RDL", "DB", 7.5], ["Stag RDL to Lunge", "DB", 7.5], ["Balance RDL", "", ""], ["Hamstring Thrust", "DB", "1x"], ["RDL x2 Dumbbells", "DB", "2x7.5"], ["RDL x1 Dumbbell", "DB", "1x"]] },
    17: { title: "Complete Upper Body", exercises: [["Chest Press", "DB", "2x7.5"], ["Tricep Press/Skullcrushers", "DB", "2x7.5"], ["Pullovers", "DB", "2x7.5"], ["Diamond Press", "DB", "2x7.5"], ["Landmine Row", "B", "2x4"], ["Arnold Press", "DB", "2x4"], ["Lateral to Frontal Arcs", "DB", "2x4"], ["Partial Rear Delt Flyes", "DB", "2x4"], ["Around the World", "DB", "2x4"]] },
    18: { title: "Glute Workout \u2014 Supersets", exercises: [["Warm Up Walks", "", ""], ["Sumo Squat Deadlift", "B", 17.5], ["Banded Hip Thrust", "DB", 15], ["Hip Thrust Pulses", "DB", 15], ["Elevated Lunge", "DB", "2x7.5"], ["Bodyweight Fwd Lean Hand Tap", "DB", "2x7.5"], ["Rear Step Lunge", "DB", "1x7.5"], ["Band Only Hip Thrust Hold", "", ""], ["x1 Leg Hip Thrust Pulses", "DB", "1x7.5"], ["Lateral Walk", "", ""], ["Squats", "", ""], ["One Side Abduction", "", ""], ["Faster Walk", "", ""]] },
    19: { title: "Muscle Building \u2014 Full Body", exercises: [["Chest Press", "DB", "2x7.5"], ["Static Lunge", "DB", "2x7.5"], ["Rear Step Fwd Lean Lunge", "DB", "2x7.5"], ["Pullovers", "DB", "2x7.5"], ["Bent Over Row", "DB", "2x7.5"], ["Sumo Squat", "B", 17.5], ["Shoulder Press", "DB", "2x3.5"], ["Push Press", "DB", "2x7.5"], ["RDL", "B", 17.5], ["Row", "B", 17.5], ["Squat", "B", 17.5], ["Press", "B", 17.5], ["Rear Lunge", "B", 17.5]] },
    20: { title: "Supersets \u2014 Arms, Abs & Core", exercises: [["Diamond Press", "DB", "2x7.5"], ["Tricep Press", "DB", "2x7.5"], ["Skullcrushers", "DB", "2x7.5"], ["Overhead Tricep Extension", "DB", "2x7.5"], ["Plank Hip Twist", "", ""], ["Plank Hips Up & Down", "", ""], ["Single Arm Plank Ladder", "", ""], ["Side Plank Lift", "", ""], ["Leg Lower Reverse Crunch", "", ""], ["Arc Crunch", "", ""], ["Toe Tap to Extension", "", ""], ["Bicep Curl Palms Up", "DB", "2x6"], ["Wide Curls Alternating", "DB", "2x6"], ["Hammer Curl", "DB", "2x6"], ["Cross Body Curl", "DB", "2x6"], ["Deadstop Tricep Push Up", "", ""], ["1 Dumbbell Curl", "DB", "1x6"]] },
    21: { title: "Dumbbell Leg Day \u2014 Step-Ups", exercises: ["Heel Elevated Squat", "Static Lunge", "Slow Step Up", "Rear Step Lunge", "Lateral Lunge", "Side Step Up", "Forward Lean Lunge", "Forward Lean Step Up", "Single Leg Calf Raise", "Finisher \u2014 Heel Elevated Squat"] },
    22: { title: "Upper Body \u2014 Chest & Back", exercises: ["Chest Press", "Chest Fly", "Single-Arm Bent-Over Row", "Pullover", "Momentum Row", "Push-Ups", "Supine Double Row", "Finisher: Alternating Renegade Row \u2192 Push-Up"] },
    23: { title: "Supersets \u2014 Glutes & Hamstrings", exercises: ["RDL \u2014 Slow Eccentric", "Sumo Deadlift \u2014 Slow Eccentric", "Slow Banded Hip Thrust", "Banded Hip Thrust \u2014 Faster Pace", "Slow Hip Thrust", "Hamstring Thrust", "Glute Bridge", "Hamstring Bridge", "Single-Leg Glute Bridge", "Single-Leg Hamstring Bridge"] },
    24: { title: "Full Body \u2014 Dumbbell Circuits", exercises: ["High Squats", "Squat to Press", "Bent Over Row", "Maker", "Romanian Deadlift (RDL)", "RDL to High Squat", "Shoulder Press", "Clean to Press", "Forward Step Alternating Lunges", "Rear Step Alternating Lunges"] },
    25: { title: "Shoulders \u2014 Dumbbell Supersets", exercises: ["Arnold Press \u2014 STAPLE", "Rear Delt Fly", "Hammer Raise", "90\xB0 Bent-Elbow Lateral Raise", "Alternating 90\xB0 Bent-Elbow Lateral Raise", "Rear Delt Row", "Upright Row", "Arc Frontal Raise", "Alternating Arc Frontal Raise", "Lateral Raise", "Partial Lateral Raise", "Partial Rear Delt Fly", "Partial Lateral Raise", "Partial Shoulder Press"] },
    26: { title: "Leg Workout \u2014 Circuits & Step-Ups", exercises: ["Sumo Deadlift Squat", "Lunge Hold", "Alternating Rear Lunge", "Romanian Deadlift (RDL)", "Step Up", "Finisher: Sumo Deadlift Hold", "Full-Range Sumo Deadlift Squat", "Bodyweight Sumo Hold", "Full-Range Sumo Deadlift Squat", "Bodyweight \xBD Reps"] },
    27: { title: "Upper Body \u2014 Antagonist Sets", exercises: ["Alternating Renegade Row", "Pullover", "Diamond Press", "Single-Arm Hammer Press", "Single-Arm Shoulder Press", "Single-Arm Rear Delt Fly", "Slow Lateral Raise", "Slow Frontal Raise", "Finisher: Landmine Row"] },
    28: { title: "Glute Workout \u2014 Iron Glutes", exercises: ["Slow Banded Hip Thrust", "\xBD-Rep Banded Hip Thrust", "Hip Thrust \u2014 5 Pulses", "Hip Thrust \u2014 1 Pulse", "Staggered Hip Thrust", "Staggered Hip Thrust Hold", "Forward-Leaning Bulgarian Lunge", "Slow Banded Hip Thrust", "\xBD-Rep Banded Hip Thrust", "Fast Banded Hip-Thrust Burnout"] },
    29: { title: "Final Full Body Workout \u2014 Hypertrophy", exercises: ["Shoulder Press", "Static Lunge \u2014 Right", "Static Lunge \u2014 Left", "Chest Press", "Paused Goblet Squat", "Pullover", "Romanian Deadlift (RDL)", "Bulgarian Lunge \u2014 Right", "Bulgarian Lunge \u2014 Left"] },
    30: { title: "Finale \u2014 Arms, Abs & Core", exercises: ["Dips (Alternative Exercise: Tricep Extensions)", "Tricep Press", "Skull Crushers", "Cross-Body Curl", "Hammer Curls", "Alternating Curls"] }
  };
  var RETREAT_DATES = ["2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28"];
  var RETREAT = {
    "2026-08-24": {
      theme: "Grounding",
      yoga: "\u201CGentle Morning Yoga\u201D (Yoga With Adriene) \u2014 06:30\u201306:50",
      training: "Iron \u2014 Combined Upper A + Lower A \u2014 09:15\u201310:15 (60 min)",
      lunch: "Big green salad, tinned tuna or chickpeas, olive oil, lemon",
      dinner: "Baked salmon, roasted vegetables, herb yoghurt sauce",
      treatment: "15:30 Onsen \u2014 Contrast Bath and Sauna",
      evening: "\u201CYoga Rinse\u201D (Yoga With Adriene), 15 min",
      skinNote: "Body moisturiser/oil on damp skin straight after every shower. No at-home actives this week."
    },
    "2026-08-25": {
      theme: "Movement",
      yoga: "\u201CYoga For The Future\u201D (Yoga With Adriene) \u2014 06:30\u201307:00",
      training: "Cycling \u2014 ROUVY, easy Zone 2 \u2014 09:25\u201310:10 (45 min)",
      lunch: "Soup (fridge leftovers or recipe)",
      dinner: "Stir-fried chicken and greens, ginger, garlic, tamari",
      treatment: "13:00 You Glow \u2014 Brazilian Lymphatic Drainage Massage",
      evening: "\u201C10-Minute Bedtime Yoga\u201D (Yoga With Adriene)",
      skinNote: "Body moisturiser/oil on damp skin after shower."
    },
    "2026-08-26": {
      theme: "Release",
      yoga: "\u201C20 Min Deep Fascia Stretch \u2014 Yin Yoga\u201D (Sarah Beth Yoga) \u2014 06:30\u201306:50",
      training: "Iron \u2014 Upper B \u2014 09:15\u201309:45 (30 min, yoga finisher skipped)",
      lunch: "Boiled eggs, avocado, sourdough or rye",
      dinner: "Grilled fish, steamed greens, lemon (kept simple)",
      treatment: "15:15 Blue Lagoon \u2014 Honey & Cocoa Body Wrap Ritual",
      evening: "Legs-up-the-wall, 10 min",
      skinNote: "Hydrate well \u2014 sauna heat pulls extra moisture. Moisturiser straight after."
    },
    "2026-08-27": {
      theme: "Restore",
      yoga: "\u201CYoga For Beginners \u2014 30 Min\u201D (Yoga With Adriene) \u2014 06:30\u201307:00",
      training: "Cycling \u2014 ROUVY, easy Zone 2 \u2014 09:25\u201310:00 (30\u201340 min)",
      lunch: "Leftovers or grain bowl (quinoa, roast veg, feta, seeds)",
      dinner: "\u201CTreat\u201D night \u2014 mushroom risotto, glass of wine",
      treatment: "15:15 You Glow \u2014 Detox Cleansing Facial (hydrating focus \u2014 tell therapist skin is post-sun/dry)",
      evening: "\u201CYoga Rinse\u201D (Yoga With Adriene), 15 min",
      skinNote: "Facial is hydration-only \u2014 no exfoliation/actives today."
    },
    "2026-08-28": {
      theme: "Integration",
      yoga: "\u201CYoga Morning Fresh\u201D (Yoga With Adriene) \u2014 06:30\u201307:05",
      training: "Iron \u2014 Lower B \u2014 09:30\u201310:00 (30 min, mobility finisher skipped)",
      lunch: "Big salad, use up what's left in the fridge",
      dinner: "Celebratory \u2014 herb-crusted lamb (or vegetarian roast)",
      treatment: "No spa treatment confirmed yet \u2014 dentist 10am, Holly ear check (Felipe) 12:10pm",
      evening: "\u201CYoga For Gratitude\u201D (Yoga With Adriene), 35 min",
      skinNote: "Full moisturising routine after \u2014 take your time. Week's actives pause ends here."
    }
  };
  var RETREAT_CONSTANTS = {
    breakfast: "Kefir chia pudding (soak overnight, batch every 2\u20133 days)",
    snack: "Green smoothie \u2014 spinach, frozen banana, cucumber, ginger, coconut water/milk, nut butter"
  };
  var RECIPE_SEED = [
    {
      id: "r-1",
      name: "Kefir Chia Pudding",
      ingredients: [
        { name: "chia seeds", qty: 4, unit: "tbsp" },
        { name: "kefir", qty: 1.5, unit: "cup" },
        { name: "honey", qty: 1, unit: "tbsp" },
        { name: "berries", qty: 0.5, unit: "cup" },
        { name: "mixed nuts/seeds", qty: 2, unit: "tbsp" }
      ],
      instructions: "Soak chia in kefir overnight (roughly 1 part chia to 4 parts kefir), honey or vanilla stirred through. Top with berries and toasted nuts. Batch every 2\u20133 days."
    },
    {
      id: "r-2",
      name: "Green Smoothie",
      ingredients: [
        { name: "spinach", qty: 1, unit: "cup" },
        { name: "frozen banana", qty: 1, unit: "" },
        { name: "cucumber", qty: 0.5, unit: "" },
        { name: "ginger", qty: 1, unit: "tsp" },
        { name: "coconut water/milk", qty: 1, unit: "cup" },
        { name: "nut butter", qty: 1, unit: "tbsp" }
      ],
      instructions: "Blend all. Good just before or after morning yoga/walk."
    },
    {
      id: "r-3",
      name: "Baked Salmon with Herb Yoghurt",
      ingredients: [
        { name: "salmon fillet", qty: 1, unit: "" },
        { name: "lemon", qty: 1, unit: "" },
        { name: "dill", qty: 2, unit: "tbsp" },
        { name: "Greek yoghurt", qty: 0.5, unit: "cup" },
        { name: "garlic", qty: 1, unit: "clove" },
        { name: "salt", qty: 1, unit: "pinch" }
      ],
      instructions: "Bake salmon 12\u201315 min at 200\xB0C with lemon and dill. Sauce: Greek yoghurt, chopped dill, lemon zest, garlic, salt."
    },
    {
      id: "r-4",
      name: "Mushroom Risotto",
      ingredients: [
        { name: "arborio rice", qty: 1, unit: "cup" },
        { name: "mixed mushrooms", qty: 250, unit: "g" },
        { name: "butter", qty: 2, unit: "tbsp" },
        { name: "white wine", qty: 0.5, unit: "cup" },
        { name: "stock", qty: 3, unit: "cup" },
        { name: "parmesan", qty: 0.33, unit: "cup" },
        { name: "thyme", qty: 1, unit: "tsp" }
      ],
      instructions: "Saut\xE9 mushrooms in butter, add rice, wine, stock gradually. Parmesan and a knob of butter to finish. Fresh thyme."
    },
    {
      id: "r-5",
      name: "Herb-Crusted Lamb",
      ingredients: [
        { name: "lamb backstrap", qty: 500, unit: "g" },
        { name: "rosemary", qty: 2, unit: "tbsp" },
        { name: "garlic", qty: 2, unit: "clove" },
        { name: "breadcrumbs", qty: 0.5, unit: "cup" },
        { name: "dijon mustard", qty: 2, unit: "tbsp" }
      ],
      instructions: "Crust lamb with rosemary, garlic, breadcrumbs, dijon. Roast to liking. Serve with roast vegetables and pan jus."
    }
  ];
  var BLOCKS = [
    {
      name: "Block 1 \u2014 Strength Priority",
      weeks: "Weeks 1\u20136",
      days: [
        "__IRON_BLOCK1__",
        "Cycling \u2014 ROUVY, Zone 2 (45 min)",
        "__IRON_BLOCK1__",
        "__PILATES_ROTATION__",
        "__IRON_BLOCK1__",
        "Cycling \u2014 ROUVY, Zone 2 (45 min)",
        "__PILATES_ROTATION__"
      ]
    },
    {
      name: "Block 2 \u2014 Cycling Priority",
      weeks: "Weeks 7\u201318",
      days: [
        "__CYCLING_BLOCK2__",
        "__IRON_BLOCK2_FULLBODY__",
        "__CYCLING_BLOCK2__",
        "__PILATES_ROTATION__",
        "__CYCLING_BLOCK2__",
        "__IRON_BLOCK2_FULLBODY__",
        "__PILATES_ROTATION__"
      ]
    },
    {
      name: "Block 3 \u2014 Running Priority",
      weeks: "Weeks 19\u201327",
      days: [
        "__C25K_ROTATION__",
        "Iron \u2014 Full Body maintenance (40 min)",
        "__C25K_ROTATION__",
        "__PILATES_ROTATION__",
        "__C25K_ROTATION__",
        "Iron \u2014 Full Body maintenance (40 min)",
        "__PILATES_ROTATION__"
      ]
    },
    {
      name: "Block 4 \u2014 Pilates / Yoga / Mobility Priority",
      weeks: "Weeks 28\u201333",
      days: [
        "__IRON_BLOCK4__",
        "__PILATES_BLOCK4__",
        "__IRON_BLOCK4__",
        "__PILATES_BLOCK4__",
        "__IRON_BLOCK4__",
        "__PILATES_BLOCK4__",
        "Yoga \u2014 full practice"
      ]
    }
  ];
  function parseDateStamp(value) {
    const m = value.match(/^(\d{4})(\d{2})(\d{2})(T(\d{2})(\d{2}))?/);
    if (!m) return null;
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: m[4] ? `${m[5]}:${m[6]}` : null };
  }
  function addDaysToISO(iso, days) {
    const d = /* @__PURE__ */ new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  var SELF_CALENDAR_EMAILS = ["ktassell@bigpond.com", "kirstytassell@outlook.com"];
  function parseICS(text, windowStartISO, windowEndISO) {
    const unfolded = text.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
    const lines = unfolded.split("\n");
    const rawEvents = [];
    let cur = null;
    for (const line of lines) {
      if (line.startsWith("BEGIN:VEVENT")) {
        cur = { exdates: [] };
        continue;
      }
      if (line.startsWith("END:VEVENT")) {
        if (cur) {
          if (!cur.endTime && cur.duration && cur.time) {
            const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(cur.duration);
            if (m) {
              const days = parseInt(m[1] || "0", 10);
              const hours = parseInt(m[2] || "0", 10);
              const mins = parseInt(m[3] || "0", 10);
              if (days === 0 && (hours || mins)) {
                const [sh, sm] = cur.time.split(":").map(Number);
                let totalMin = sh * 60 + sm + hours * 60 + mins;
                const endH = Math.min(23, Math.floor(totalMin / 60));
                const endM = totalMin % 60;
                cur.endTime = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
                cur.endDate = cur.date;
              }
            }
          }
          rawEvents.push(cur);
        }
        cur = null;
        continue;
      }
      if (!cur) continue;
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const rawKey = line.slice(0, idx);
      const value = line.slice(idx + 1);
      const key = rawKey.split(";")[0];
      if (key === "SUMMARY") cur.summary = value.replace(/\\,/g, ",").replace(/\\n/gi, " ");
      if (key === "DTSTART") {
        const p = parseDateStamp(value);
        if (p) {
          cur.date = p.date;
          cur.time = p.time;
        }
      }
      if (key === "DTEND") {
        const p = parseDateStamp(value);
        if (p) {
          cur.endDate = p.date;
          cur.endTime = p.time;
        }
      }
      if (key === "DURATION") cur.duration = value;
      if (key === "UID") cur.uid = value;
      if (key === "RRULE") cur.rrule = value;
      if (key === "EXDATE") {
        value.split(",").forEach((v) => {
          const p = parseDateStamp(v);
          if (p) cur.exdates.push(p.date);
        });
      }
      if (key === "RECURRENCE-ID") {
        const p = parseDateStamp(value);
        if (p) cur.recurrenceId = p.date;
      }
      if (key === "STATUS") cur.status = value.trim().toUpperCase();
      if (key === "ATTENDEE") {
        const partstatMatch = /PARTSTAT=([A-Z-]+)/i.exec(rawKey);
        const emailParamMatch = /EMAIL=([^;:]+)/i.exec(rawKey);
        const email = (emailParamMatch ? emailParamMatch[1] : value.replace(/^mailto:/i, "")).toLowerCase();
        if (partstatMatch && partstatMatch[1].toUpperCase() === "DECLINED" && SELF_CALENDAR_EMAILS.includes(email)) {
          cur.selfDeclined = true;
        }
      }
    }
    const masters = rawEvents.filter((e) => !e.recurrenceId);
    const overrides = rawEvents.filter((e) => e.recurrenceId);
    const overrideMap = {};
    overrides.forEach((o) => {
      overrideMap[`${o.uid}::${o.recurrenceId}`] = o;
    });
    const results = [];
    for (const ev of masters) {
      if (!ev.date) continue;
      if (ev.status === "CANCELLED" || ev.selfDeclined) continue;
      if (!ev.rrule) {
        const override = overrideMap[`${ev.uid}::${ev.date}`];
        if (override && (override.status === "CANCELLED" || override.selfDeclined)) continue;
        results.push(override || ev);
        continue;
      }
      const parts = {};
      ev.rrule.split(";").forEach((p) => {
        const [k, v] = p.split("=");
        parts[k] = v;
      });
      const freq = parts.FREQ;
      const interval = parseInt(parts.INTERVAL || "1", 10);
      const until = parts.UNTIL ? addDaysToISO(parseDateStamp(parts.UNTIL).date, 1) : null;
      const count = parts.COUNT ? parseInt(parts.COUNT, 10) : null;
      if (!freq || !["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) {
        results.push(ev);
        continue;
      }
      let occDate = ev.date;
      let occCount = 0;
      let iterations = 0;
      while (iterations < 500) {
        iterations++;
        if (until && occDate > until) break;
        if (count && occCount >= count) break;
        if (occDate > windowEndISO) break;
        if (occDate >= windowStartISO && !ev.exdates.includes(occDate)) {
          const override = overrideMap[`${ev.uid}::${occDate}`];
          if (override) {
            if (override.status !== "CANCELLED" && !override.selfDeclined) results.push(override);
          } else {
            results.push({ ...ev, date: occDate });
          }
        }
        occCount++;
        if (freq === "DAILY") occDate = addDaysToISO(occDate, interval);
        else if (freq === "WEEKLY") occDate = addDaysToISO(occDate, 7 * interval);
        else if (freq === "MONTHLY") {
          const d = /* @__PURE__ */ new Date(occDate + "T00:00:00Z");
          d.setUTCMonth(d.getUTCMonth() + interval);
          occDate = d.toISOString().slice(0, 10);
        } else if (freq === "YEARLY") {
          const d = /* @__PURE__ */ new Date(occDate + "T00:00:00Z");
          d.setUTCFullYear(d.getUTCFullYear() + interval);
          occDate = d.toISOString().slice(0, 10);
        }
      }
    }
    return results;
  }
  var EXTRA_SEED = [
    { id: "sew-1", date: todayDateOnly(), text: "Cover body model with .5mm foam", source: "sewing" },
    { id: "sew-2", date: todayDateOnly(), text: "Mark body lines", source: "sewing" },
    { id: "sew-3", date: todayDateOnly(), text: "Make moulage (once foam + body lines done)", source: "sewing" },
    { id: "sew-4", date: todayDateOnly(), text: "Dotti t-shirt as knit base \u2014 measure stretch %, make slopers at various stretch %s", source: "sewing" },
    { id: "sew-5", date: todayDateOnly(), text: "Go through iPhone photos to decide on makes", source: "sewing" },
    { id: "sew-6", date: todayDateOnly(), text: "Second-hand Lutterloh alerts \u2014 keep watching", source: "sewing" },
    { id: "sew-7", date: todayDateOnly(), text: "Bags? \u2014 decide on project", source: "sewing" },
    { id: "sew-8", date: todayDateOnly(), text: "Bucket hats? \u2014 decide on project", source: "sewing" },
    { id: "sew-9", date: todayDateOnly(), text: "Go through fabric bins", source: "sewing" },
    { id: "life-1", date: todayDateOnly(), text: "Order new iPhone + case + screen protector", source: "life" },
    { id: "life-2", date: todayDateOnly(), text: "Shopping list and Woolworths order", source: "life" },
    { id: "life-3", date: todayDateOnly(), text: "Make massage and soak bookings", source: "life" },
    { id: "life-4", date: todayDateOnly(), text: "Order MV for Holly's food and hemp seed", source: "life" },
    { id: "life-5", date: todayDateOnly(), text: "Follow up replacing Ray-Ban lens, and prescription lenses on all other glasses", source: "life" },
    { id: "life-6", date: todayDateOnly(), text: "Kefir chia puddings for breakfast (batch)", source: "life" },
    { id: "life-7", date: todayDateOnly(), text: "Holly \u2014 slippery elm", source: "life" },
    { id: "life-8", date: todayDateOnly(), text: "Laundry", source: "life" },
    { id: "life-9", date: todayDateOnly(), text: "Plants", source: "life" },
    { id: "life-10", date: todayDateOnly(), text: "Wallet", source: "life" },
    { id: "life-11", date: todayDateOnly(), text: "Go back and look at NZ trip \u2014 timing, pacing etc", source: "life" },
    { id: "life-12", date: todayDateOnly(), text: "Holly \u2014 homemade food costing and trial", source: "life" }
  ];
  var NUTRITION_TARGET_MAX = { calories: 1e4, protein: 1e3, carbs: 1500, fat: 500, fiber: 200, calcium: 5e3 };
  function sanitizeNutritionTargets(targets) {
    if (!targets) return targets;
    const cleaned = { ...targets };
    let changed = false;
    Object.keys(NUTRITION_TARGET_MAX).forEach((field) => {
      const v = cleaned[field];
      if (typeof v === "number" && v > NUTRITION_TARGET_MAX[field]) {
        cleaned[field] = null;
        changed = true;
      }
    });
    return changed ? cleaned : targets;
  }
  var PER_SERVING_MACRO_MAX = { calories: 5e3, protein: 300, carbs: 500, fat: 300, fiber: 100, calcium: 3e3 };
  function clampMacroValue(field, num) {
    if (typeof num !== "number" || isNaN(num)) return num;
    const cap = PER_SERVING_MACRO_MAX[field] || 5e3;
    return Math.min(num, cap);
  }
  function sanitizeRecipes(recipes) {
    if (!Array.isArray(recipes)) return recipes;
    let changed = false;
    const cleaned = recipes.map((r) => {
      let rChanged = false;
      const next = { ...r };
      Object.keys(PER_SERVING_MACRO_MAX).forEach((field) => {
        const v = next[field];
        if (typeof v === "number" && v > PER_SERVING_MACRO_MAX[field]) {
          next[field] = null;
          rChanged = true;
        }
      });
      if (rChanged) changed = true;
      return rChanged ? next : r;
    });
    return changed ? cleaned : recipes;
  }
  function sanitizeMealsExtraLogs(meals) {
    if (!meals || typeof meals !== "object") return meals;
    let changed = false;
    const cleaned = {};
    Object.keys(meals).forEach((date) => {
      const entry = meals[date];
      if (!entry || !Array.isArray(entry.extraLogs) || entry.extraLogs.length === 0) {
        cleaned[date] = entry;
        return;
      }
      let entryChanged = false;
      const nextLogs = entry.extraLogs.map((log) => {
        let logChanged = false;
        const nextLog = { ...log };
        Object.keys(PER_SERVING_MACRO_MAX).forEach((field) => {
          const v = nextLog[field];
          if (typeof v === "number" && v > PER_SERVING_MACRO_MAX[field]) {
            nextLog[field] = 0;
            logChanged = true;
          }
        });
        if (logChanged) entryChanged = true;
        return logChanged ? nextLog : log;
      });
      if (entryChanged) {
        changed = true;
        cleaned[date] = { ...entry, extraLogs: nextLogs };
      } else cleaned[date] = entry;
    });
    return changed ? cleaned : meals;
  }
  function todayDateOnly() {
    return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  }
  var ZIIP_BLSOYL_START = "2026-10-08";
  var ZIIP_BLSOYL = [
    { t: [["Instant Lift", 6]] },
    { rest: true },
    { t: [["Refresh & Depuff", 6], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["The Everything Facial", 12]] },
    { rest: true },
    { rest: true },
    { t: [["Instant Lift", 6], ["Eyes", 2]] },
    { rest: true },
    { t: [["The Everything Facial", 12], ["Lips", 2]] },
    // [unverified] Lips duration — placeholder
    { rest: true },
    { t: [["Instant Lift", 6], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["The Everything Facial", 12]] },
    { t: [["Refresh & Depuff", 6], ["Instant Lift", 6]] },
    { rest: true },
    { t: [["Instant Lift", 6], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["Refresh & Depuff", 6], ["Sculpt", 6], ["Eyes", 2]] },
    { t: [["Instant Lift", 6], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["Refresh & Depuff", 6], ["Instant Lift", 6]] },
    { rest: true },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Glow Renewal", 10]] },
    { t: [["Refresh & Depuff", 6], ["Instant Lift", 6], ["Calm", 1]] },
    { rest: true },
    { t: [["The Everything Facial", 12], ["Glow Renewal", 10]] },
    { t: [["Refresh & Depuff", 6], ["Instant Lift", 6], ["Glow Renewal", 10]] }
  ];
  var ZIIP_ROTATION_START = "2026-10-21";
  var HOLIDAY = null;
  var HOLIDAY_DEFAULT = { from: "2026-11-23", to: "2026-12-06" };
  function holidayOn(d) {
    return !!(HOLIDAY && HOLIDAY.from && d >= HOLIDAY.from && (!HOLIDAY.to || d < HOLIDAY.to));
  }
  var ZIIP_AWAY_DATES = ["2026-10-29", "2026-10-30", "2026-10-31"];
  var ZIIP_FIVE_START = "2026-11-04";
  var ZIIP_FIVE = [
    { t: [["Glow Renewal", 10]] },
    { t: [["Instant Lift", 6]] },
    { t: [["The Everything Facial", 12]] },
    { t: [["Neck", 6], ["Lips", 2], ["Eyes", 2]] },
    { t: [["Plump (lip lines)", 2], ["Plump (forehead lines)", 2], ["Jowls", 3]] }
  ];
  var ZIIP_ROTATION = [
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Plump", 2]] },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Lips", 2]] },
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Plump", 2]] },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Lips", 2]] },
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Sculpt", 6]] },
    { t: [["Tone Balancer", 4], ["Plump", 2], ["Eyes", 2]] },
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Sculpt", 6]] },
    { t: [["Tone Balancer", 4], ["Plump", 2], ["Lips", 2]] },
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Sculpt", 6]] },
    { t: [["Instant Lift", 6], ["Plump", 2], ["Lips", 2]] },
    { t: [["Glow Renewal", 10], ["Jowls", 3], ["Sculpt", 6]] },
    { t: [["Tone Balancer", 4], ["Eyes", 2], ["Lips", 2]] },
    { t: [["Glow Renewal", 10], ["Plump", 2], ["Sculpt", 6]] },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Lips", 2]] }
  ];
  function isDermaplaneNight(d) {
    const dd = Number(d.split("-")[2]);
    return d >= ZIIP_ROTATION_START && dayOfWeekISO(d) === 4 && dd <= 7;
  }
  var SKIN_GRIT_ANCHOR = "2026-10-24";
  function isGritNight(d) {
    return d >= SKIN_GRIT_ANCHOR && dayOfWeekISO(d) === 6 && daysBetween(SKIN_GRIT_ANCHOR, d) % 14 === 0;
  }
  var SKIN_GRIT_STEPS = [
    "Step 1. Apply the ordinary Salicylic Acid 2% solution to open pore areas. Leave  20-25 mins",
    "Step 2: Leaving BHA on apply Innisfree super volcanic pore clay mask or The Ordinary Salicylic Acid Masuqe  and leave for ten minutes. Rise off after required length of time (warm water only) and pat dry",
    "Step 3. Apply either Emma Lewishan Cleansing Oil or Banila Co Clean it Zero cleansing balm and let sit for 20 -30 mins",
    "Step 4.Gently massage face for 2 \u2013 3mins and feel the \u201Cgrits\u201D coming out"
  ];
  function hasApptOn(todos, d) {
    return (todos || []).some((t) => t.date === d && (t.source === "calendar" || t.source === "calendar-live"));
  }
  function ziipPausedOn(d, ziipSettings) {
    const p = ziipSettings && ziipSettings.pause;
    return !!(p && p.from && d >= p.from && (!p.to || d < p.to)) || holidayOn(d);
  }
  function ziipPausedDaysBefore(dateStr, startStr, ziipSettings) {
    let n = 0;
    for (let d = startStr; d < dateStr; d = addDaysISO(d, 1)) if (ziipPausedOn(d, ziipSettings)) n++;
    return n;
  }
  function skinExtrasForDate(d, isRetreatDay, hasAppt, ziipSettings) {
    if (isRetreatDay || holidayOn(d)) return [];
    const out = [];
    if (hasAppt && d >= ZIIP_FIVE_START && !ZIIP_AWAY_DATES.includes(d) && !ziipPausedOn(d, ziipSettings)) out.push({ name: "4 min facial", note: "before you go out" });
    if (isDermaplaneNight(d)) out.push({ name: "Dermaplaning", note: "tonight, replaces exfoliation" });
    if (isGritNight(d)) out.push({ name: "Skin gritting", note: "steps are on the Skin tab" });
    return out;
  }
  var ZIIP_14_DAY_LIFT_START = "2026-09-23";
  var ZIIP_14_DAY_LIFT = [
    { t: [["The Everything Facial", 12]] },
    { t: [["Neck", 6], ["Sculpt", 6], ["Eyes", 2]] },
    { t: [["The Everything Facial", 12], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["Refresh & Depuff", 6], ["Eyes", 2], ["Instant Lift", 6]] },
    { t: [["The Everything Facial", 12], ["Glow Renewal", 10]] },
    { t: [["The Everything Facial", 12]] },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Glow Renewal", 10]] },
    { t: [["Instant Lift", 6], ["Glow Renewal", 10]] },
    { rest: true },
    { t: [["Refresh & Depuff", 6], ["Sculpt", 6], ["Eyes", 2]] },
    { t: [["The Everything Facial", 12], ["Glow Renewal", 10]] },
    { t: [["Refresh & Depuff", 6], ["Sculpt", 6], ["Eyes", 2]] },
    { t: [["Instant Lift", 6], ["Eyes", 2], ["Glow Renewal", 10]] }
  ];
  var ZIIP_HOLD_START = "2026-12-15";
  function ziipFiveIdxCalendar(dateStr, ziipSettings) {
    const pushes = ziipSettings && ziipSettings.pushes || [];
    const skipped = ZIIP_AWAY_DATES.filter((a) => a >= ZIIP_FIVE_START && a < dateStr).length + pushes.filter((q) => q >= ZIIP_FIVE_START && q < dateStr && !ZIIP_AWAY_DATES.includes(q) && !ziipPausedOn(q, ziipSettings)).length + ziipPausedDaysBefore(dateStr, ZIIP_FIVE_START, ziipSettings);
    return (daysBetween(ZIIP_FIVE_START, dateStr) - skipped) % ZIIP_FIVE.length;
  }
  function ziipFiveIdxHold(dateStr, ziipSettings, ziipDone) {
    let idx = ziipFiveIdxCalendar(ZIIP_HOLD_START, ziipSettings);
    const today = todayISO();
    for (let d = ZIIP_HOLD_START; d < dateStr; d = addDaysISO(d, 1)) {
      if (ziipPausedOn(d, ziipSettings) || ZIIP_AWAY_DATES.includes(d)) continue;
      if (d < today) {
        const doneForD = ziipDone && ziipDone[d] || {};
        if (ZIIP_FIVE[idx].t.every(([name]) => doneForD[name])) idx = (idx + 1) % ZIIP_FIVE.length;
      } else {
        idx = (idx + 1) % ZIIP_FIVE.length;
      }
    }
    return idx;
  }
  function computeZiipForDate(dateStr, ziipSettings, ziipDone) {
    if (dateStr >= ZIIP_FIVE_START) {
      if (ziipPausedOn(dateStr, ziipSettings)) return { ziipDayIdx: 0, ziipToday: { rest: true, away: true, paused: true }, ziipPlanName: "Five-day rotation", ziipPlanLength: ZIIP_FIVE.length };
      if (ZIIP_AWAY_DATES.includes(dateStr)) return { ziipDayIdx: 0, ziipToday: { rest: true, away: true }, ziipPlanName: "Five-day rotation", ziipPlanLength: ZIIP_FIVE.length };
      const idx2 = dateStr >= ZIIP_HOLD_START ? ziipFiveIdxHold(dateStr, ziipSettings, ziipDone) : ziipFiveIdxCalendar(dateStr, ziipSettings);
      return { ziipDayIdx: idx2, ziipToday: ZIIP_FIVE[idx2], ziipPlanName: "Five-day rotation", ziipPlanLength: ZIIP_FIVE.length };
    }
    if (dateStr >= ZIIP_ROTATION_START) {
      if (ZIIP_AWAY_DATES.includes(dateStr)) return { ziipDayIdx: 0, ziipToday: { rest: true, away: true }, ziipPlanName: "Two-week rotation", ziipPlanLength: ZIIP_ROTATION.length };
      const pushes = ziipSettings && ziipSettings.pushes || [];
      const skipped = ZIIP_AWAY_DATES.filter((a) => a >= ZIIP_ROTATION_START && a < dateStr).length + pushes.filter((q) => q >= ZIIP_ROTATION_START && q < dateStr && !ZIIP_AWAY_DATES.includes(q)).length;
      const idx2 = (daysBetween(ZIIP_ROTATION_START, dateStr) - skipped) % ZIIP_ROTATION.length;
      return { ziipDayIdx: idx2, ziipToday: ZIIP_ROTATION[idx2], ziipPlanName: "Two-week rotation", ziipPlanLength: ZIIP_ROTATION.length };
    }
    if (dateStr >= ZIIP_BLSOYL_START) {
      const idx2 = Math.max(0, daysBetween(ZIIP_BLSOYL_START, dateStr));
      const plan2 = idx2 < ZIIP_BLSOYL.length ? ZIIP_BLSOYL[idx2] : null;
      return { ziipDayIdx: idx2, ziipToday: plan2, ziipPlanName: "Best-Looking Skin of Your Life", ziipPlanLength: ZIIP_BLSOYL.length };
    }
    if (dateStr >= ZIIP_14_DAY_LIFT_START) {
      const idx2 = Math.max(0, daysBetween(ZIIP_14_DAY_LIFT_START, dateStr));
      const plan2 = idx2 < ZIIP_14_DAY_LIFT.length ? ZIIP_14_DAY_LIFT[idx2] : null;
      return { ziipDayIdx: idx2, ziipToday: plan2, ziipPlanName: "14-Day Lift", ziipPlanLength: ZIIP_14_DAY_LIFT.length };
    }
    const idx = Math.max(0, daysBetween(ziipSettings.startDate, dateStr));
    const plan = idx < ZIIP_PLAN.length ? ZIIP_PLAN[idx] : null;
    return { ziipDayIdx: idx, ziipToday: plan, ziipPlanName: "Tone Reset", ziipPlanLength: ZIIP_PLAN.length };
  }
  function carriedOverZiipTreatments(viewDate, ziipSettings, ziipDone) {
    const carried = [];
    if (viewDate > todayISO()) return carried;
    const done = ziipDone || {};
    if (ziipPausedOn(viewDate, ziipSettings)) return carried;
    for (let i = 1; i <= 30; i++) {
      const d = addDaysISO(viewDate, -i);
      if (ziipPausedOn(d, ziipSettings)) break;
      if (d >= ZIIP_HOLD_START) continue;
      if ((ziipSettings && ziipSettings.pushes || []).includes(d)) continue;
      if (d < ziipSettings.startDate && d < ZIIP_14_DAY_LIFT_START) break;
      if (viewDate >= ZIIP_FIVE_START && d < ZIIP_FIVE_START) break;
      if (viewDate >= ZIIP_ROTATION_START && d < ZIIP_ROTATION_START) break;
      const { ziipToday } = computeZiipForDate(d, ziipSettings);
      if (!ziipToday || ziipToday.rest) continue;
      const doneForD = done[d] || {};
      ziipToday.t.forEach(([name, mins]) => {
        if (!doneForD[name]) carried.push({ name, mins, fromDate: d });
      });
    }
    return carried;
  }
  var PILATES_ANCHOR_DATE = "2026-09-24";
  var PILATES_PRE_ROTATION_FALLBACK = "Pilates \u2014 Nell Hoess Level 4, Full Body";
  var PILATES_LEVEL4_SERIES = [
    "Pilates \u2014 Nell Hoess Level 4A, Stability focus (60 min)",
    "Pilates \u2014 Nell Hoess Level 4B, Warmup focus (43 min)",
    "Pilates \u2014 Nell Hoess Level 4C, Leg & footwork focus (60 min)",
    "Pilates \u2014 Nell Hoess Level 4D, Abdominal focus (38 min)",
    "Pilates \u2014 Nell Hoess Level 4E, Feet in straps focus (42 min)",
    "Pilates \u2014 Nell Hoess Level 4F, Lunge and Hip Disassociation (40 min)",
    "Pilates \u2014 Nell Hoess Level 4G, Long and Short Box focus (46 min)",
    "Pilates \u2014 Nell Hoess Level 4, Full Body (60 min)"
  ];
  var PILATES_LEVEL5_SERIES = [
    "Pilates \u2014 Nell Hoess Level 5A, Stability focus (45 min)",
    "Pilates \u2014 Nell Hoess Level 5B, Warmup focus (33 min)",
    "Pilates \u2014 Nell Hoess Level 5C, Leg & footwork focus (48 min)",
    "Pilates \u2014 Nell Hoess Level 5D, Abdominal focus (39 min)",
    "Pilates \u2014 Nell Hoess Level 5E, Feet in straps focus (30 min)",
    "Pilates \u2014 Nell Hoess Level 5F, Lunge and Hip Disassociation (34 min)",
    "Pilates \u2014 Nell Hoess Level 5G, Long and Short Box focus (36 min)",
    "Pilates \u2014 Nell Hoess Level 5, Full Body (64 min)"
  ];
  var PILATES_LEVEL6_SERIES = [
    "Pilates \u2014 Nell Hoess Level 6A, Stability focus (45 min)",
    "Pilates \u2014 Nell Hoess Level 6B, Warmup focus (37 min)",
    "Pilates \u2014 Nell Hoess Level 6C, Leg & footwork focus (47 min)",
    "Pilates \u2014 Nell Hoess Level 6D, Abdominal focus (39 min)",
    "Pilates \u2014 Nell Hoess Level 6E, Feet in straps focus (53 min)",
    "Pilates \u2014 Nell Hoess Level 6F, Lunge and Hip Disassociation (34 min)",
    "Pilates \u2014 Nell Hoess Level 6G, Long and Short Box focus (50 min)",
    "Pilates \u2014 Nell Hoess Level 6, Full Body (56 min)"
  ];
  var PILATES_ROTATION_SERIES = [...PILATES_LEVEL4_SERIES, ...PILATES_LEVEL5_SERIES, ...PILATES_LEVEL6_SERIES];
  var PILATES_ALL_OPTIONS = [...PILATES_ROTATION_SERIES];
  var ISSY_PLAYLIST_URL = "https://www.youtube.com/watch?v=Pn5wqCc7kfo&list=PLWMDRINv6d3dgzRikUgx_Fg-GHY22r5IX&index=2";
  var PILATES_ISSY_SERIES = [
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 1: 40 min full body at-home reformer reset (41:13)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 2: 45 min flow with no extra equipment (46:14)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 3: 40 mins of all the good stuff (40:34)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 4: 50 mins obliques, stability and the box (50:20)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 5: 45 min full body flow + fiery glutes (45:51)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 6: 40 min restorative flow (42:10)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 7: 30 min dynamic burner, quads and core (33:43)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 8: 60 min full body stability series (57:23)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Bonus: 30 min head-to-toe stretch on the reformer (35:42)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 9: 45 mins deep core, dynamic upper and lower body (47:57)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 10: 40 min dynamic Pilates to feel refreshed (41:50)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 11: 50 min we\u2019ve been building to this (50:32)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 12: 50 min full body reformer with dumbbells (50:53)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 13: 45 min glutes and core burner (48:02)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 14: 45 min all over goodness with teasers + splits (44:49)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 15: 15 min legs, 10 min core, 10 min arms (39:51)",
    "Pilates \u2014 Move With Issy, 4 Week Reformer Pilates Challenge Class 16: bookending with 45 mins of creative spicy fun (44:07)"
  ];
  var PILATES_BLOCK4_SERIES = [...PILATES_LEVEL5_SERIES, ...PILATES_LEVEL6_SERIES, ...PILATES_ISSY_SERIES, ...PILATES_LEVEL4_SERIES];
  function pilatesSlotNumber(dateStr) {
    const daysSince = daysBetween(PILATES_ANCHOR_DATE, dateStr);
    if (daysSince < 0) return null;
    const weekNum = Math.floor(daysSince / 7);
    const remainder = daysSince % 7;
    return weekNum * 2 + (remainder === 0 ? 0 : 1);
  }
  function computePilatesRestartSession(calendarDate, shift = 0) {
    const idx = PILATES_RESTART_INDEX + pilatesSlotNumber(calendarDate) - pilatesSlotNumber(PILATES_RESTART_DATE) - shift;
    const len = PILATES_ROTATION_SERIES.length;
    return PILATES_ROTATION_SERIES[(idx % len + len) % len];
  }
  function computePilatesSession(dateStr, shift = 0) {
    const n = pilatesSlotNumber(dateStr);
    if (n === null) return PILATES_PRE_ROTATION_FALLBACK;
    const eff = Math.max(0, n - shift);
    const idx = (eff % PILATES_ROTATION_SERIES.length + PILATES_ROTATION_SERIES.length) % PILATES_ROTATION_SERIES.length;
    return PILATES_ROTATION_SERIES[idx];
  }
  var C25K_PROGRAM = [
    "C25K Week 1 \u2014 30 min: 5 min brisk walk warm-up, 20 min alternating 60s jog/90s walk, 5 min cool-down @ 7km/h",
    "C25K Week 2 \u2014 30 min: 5 min brisk walk warm-up, 20 min alternating 90s jog/60s walk, 5 min cool-down @ 7.3km/h",
    "C25K Week 3 \u2014 28 min: 5 min brisk walk warm-up, 2 rounds of (90s jog/90s walk + 3min jog/3min walk), 5 min cool-down @ 7.5km/h",
    "C25K Week 4 \u2014 31.5 min: 5 min brisk walk warm-up, jog3/walk1.5/jog5/walk2.5/jog3/walk1.5/jog5 (mins), 5 min brisk walk cool-down @ 7.7km/h",
    [
      "C25K Week 5 Day 1 \u2014 31 min: 5 min warm-up walk, jog5/walk3/jog5/walk3/jog5 (mins), 5 min cool-down walk @ 8km/h",
      "C25K Week 5 Day 2 \u2014 31 min: 5 min warm-up, 8 min jog, 5 min walk, 8 min jog, 5 min cool-down walk @ 8km/h",
      "C25K Week 5 Day 3 \u2014 30 min: 5 min brisk walk warm-up, 20 min jog, 5 min cool-down @ 8km/h"
    ],
    [
      "C25K Week 6 Day 1 \u2014 34 min: 5 min warm-up, jog5/walk3/jog8/walk3/jog5 (mins), 5 min cool-down @ 8km/h",
      "C25K Week 6 Day 2 \u2014 33 min: 5 min warm-up, 10 min jog, 3 min walk, 10 min jog, 5 min cool-down @ 8km/h",
      "C25K Week 6 Day 3 \u2014 32 min: 5 min warm-up, 22 min jog, 5 min cool-down @ 8km/h"
    ],
    "C25K Week 7 \u2014 35 min: 5 min warm-up, 25 min jog, 5 min cool-down @ 8.2km/h",
    "C25K Week 8 \u2014 38 min: 5 min warm-up, 28 min jog, 5 min cool-down @ 8.4km/h",
    "C25K Week 9 \u2014 40 min: 5 min warm-up, 30 min jog, 5 min cool-down @ 8.5km/h"
  ];
  var RUN_DAY_FOLLOWUP = ["Caroline Girvan Stretch (20 min)", "Hip stretch (15 min)", "Full body yoga"];
  var C25K_RUN_SLOTS = C25K_PROGRAM.flatMap((w) => Array.isArray(w) ? w : [w, w, w]);
  function computeC25KSession(dateStr, block2StartDate, shift = 0) {
    const daysSince = daysBetween(block2StartDate, dateStr);
    const weekInBlock = Math.max(0, Math.floor(daysSince / 7));
    const dow = dayOfWeekISO(dateStr);
    const runDayIndex = dow === 1 ? 0 : dow === 3 ? 1 : dow === 5 ? 2 : 0;
    const idx = Math.min(C25K_RUN_SLOTS.length - 1, Math.max(0, weekInBlock * 3 + runDayIndex - shift));
    return `${C25K_RUN_SLOTS[idx]} + ${RUN_DAY_FOLLOWUP[runDayIndex]}`;
  }
  var IRON_BLOCK1_SCHEDULE = [
    { mon: [1, 2], wed: [4], fri: [3, 5] },
    { mon: [6, 7], wed: [9], fri: [8, 10] },
    { mon: [11, 12], wed: [14], fri: [13, 15] },
    { mon: [16, 17], wed: [19], fri: [18, 20] },
    { mon: [21, 22], wed: [24], fri: [23, 25] },
    { mon: [26, 27], wed: [29], fri: [28, 30] }
  ];
  var IRON_BLOCK1_SLOTS = IRON_BLOCK1_SCHEDULE.flatMap((w) => [w.mon, w.wed, w.fri]);
  function computeIronBlock1Session(dateStr, blockStartDate, shift = 0) {
    const daysSince = daysBetween(blockStartDate, dateStr);
    const weekNum = Math.min(IRON_BLOCK1_SCHEDULE.length - 1, Math.max(0, Math.floor(daysSince / 7)));
    const dow = dayOfWeekISO(dateStr);
    const slot = dow === 1 ? 0 : dow === 3 ? 1 : 2;
    const dayNums = IRON_BLOCK1_SLOTS[Math.max(0, weekNum * 3 + slot - shift)];
    const label = dayNums.map((n) => `Day ${n} \u2014 ${IRON_DAYS[n] ? IRON_DAYS[n].title : "Full Body"}`).join(" + ");
    return `Iron Series: ${label} (${dayNums.length * 30} min)`;
  }
  var ROUVY_LEVEL_UP = [
    ["Nice And Easy | Level Up (45 min, easy)", "Activation | Level Up (60 min, medium \u2014 Endurance)", "Fun With Fundamentals | Level Up (60 min, easy \u2014 Endurance)"],
    ["Power Endurance | Level Up (44 min, easy \u2014 Strength)", "Intro to HIIT | Level Up (43 min, easy \u2014 Threshold)", "Fat Max | Level Up (50 min, easy \u2014 Endurance)"],
    ["Sprinting | Level Up (40 min, easy \u2014 Sprinting)", "Level Up - Sweet Spot | Level Up (40 min, easy \u2014 Sweet spot/tempo)", "Against The Headwind | Level Up (55 min, medium \u2014 Threshold)"],
    ["High Cadence | Level Up (40 min, easy \u2014 Cadence)", "The Ramp Challenge (35 min, hard)", "Bridge Sprints | Level Up (45 min, easy \u2014 Sprinting)"],
    ["Oxygen Detector | Level Up (35 min, easy \u2014 VO2 Max)", "Cadence Queen/King | Level Up (30 min, easy \u2014 Cadence)", "The Long Ride | Level Up (1h 20min, medium \u2014 Endurance)"],
    ["Miracle Sprints | Level Up (37 min, easy \u2014 Sprinting)", "Fat Burner 2 | Level Up (60 min, easy \u2014 Endurance)", "The Racer | Level Up (51 min, medium \u2014 VO2 Max)"]
  ];
  var CYCLING_RECOVERY_DATE = "2026-10-14";
  var CYCLING_RECOVERY_SESSION = "Cycling \u2014 Recovery ride (easy spin, tired)";
  var ROUVY_SLOTS = ROUVY_LEVEL_UP.flat();
  var GET_FITTER_START = "2026-10-21";
  var ROUVY_GET_FITTER = [
    ["Endurance | Get Fitter (40 min, easy \u2014 Endurance)", "Speeding Up | Get Fitter (36 min, easy \u2014 Threshold)", "All Out | Get Fitter (50 min, easy \u2014 Sprinting)"],
    ["Burn Fat | Get Fitter (45 min, easy \u2014 Endurance)", "Sweet Spot | Get Fitter (45 min, easy \u2014 Sweet spot/tempo)", "Cadence Drills | Get Fitter (1h 30min, medium \u2014 Cadence)"],
    ["Lead The Bunch | Get Fitter (50 min, easy \u2014 Threshold)", "Spin It Up | Get Fitter (1h 10min, easy \u2014 Cadence)", "Redline Dance | Get Fitter (45 min, easy \u2014 VO2 Max)"],
    ["The Breakaway | Get Fitter (50 min, medium \u2014 Threshold)", "The Fasted Ride | Get Fitter (40 min, easy \u2014 Endurance)", "Oxygen Needed | Get Fitter (40 min, easy \u2014 VO2 Max)"]
  ];
  var ROUVY_GET_FITTER_SLOTS = ROUVY_GET_FITTER.flat();
  var ROUVY_BACK_TO_BASICS = [
    ["Intro to Workouts | Back to Basics (24 min, easy)", "Endurance is Key | Back to Basics (37 min, easy \u2014 Endurance)", "FTP Ramp Test Lite (37 min)"],
    ["Easy Recovery | Back to Basics (22 min, easy \u2014 Recovery)", "What are Training Zones | Back to Basics (34 min, easy \u2014 Threshold)", "LO/HI Cadence | Back to Basics (28 min, easy \u2014 Cadence)"]
  ];
  var ROUVY_RESTART_SLOTS = [...ROUVY_BACK_TO_BASICS.flat(), ...ROUVY_GET_FITTER_SLOTS, ...ROUVY_LEVEL_UP.flat()];
  function cyclingSlotOrdinal(dateStr, blockStartDate) {
    const w = Math.min(ROUVY_LEVEL_UP.length - 1, Math.max(0, Math.floor(daysBetween(blockStartDate, dateStr) / 7)));
    const dow = dayOfWeekISO(dateStr);
    return w * 3 + (dow === 1 ? 0 : dow === 3 ? 1 : 2);
  }
  function computeCyclingBlockSession(dateStr, blockStartDate, shift = 0, allowRecovery = true, restarted = false) {
    if (restarted) {
      const w = Math.min(11, Math.max(0, Math.floor(daysBetween(blockStartDate, dateStr) / 7)));
      const dow0 = dayOfWeekISO(dateStr);
      const idx = w * 3 + (dow0 === 1 ? 0 : dow0 === 3 ? 1 : 2) - shift;
      return ROUVY_RESTART_SLOTS[Math.min(ROUVY_RESTART_SLOTS.length - 1, Math.max(0, idx))];
    }
    if (allowRecovery && dateStr === CYCLING_RECOVERY_DATE) return CYCLING_RECOVERY_SESSION;
    if (dateStr >= GET_FITTER_START) {
      const idx = cyclingSlotOrdinal(dateStr, blockStartDate) - cyclingSlotOrdinal(GET_FITTER_START, blockStartDate) - shift;
      return ROUVY_GET_FITTER_SLOTS[Math.min(ROUVY_GET_FITTER_SLOTS.length - 1, Math.max(0, idx))];
    }
    const daysSince = daysBetween(blockStartDate, dateStr);
    const weekNum = Math.min(ROUVY_LEVEL_UP.length - 1, Math.max(0, Math.floor(daysSince / 7)));
    const dow = dayOfWeekISO(dateStr);
    const slotIndex = dow === 1 ? 0 : dow === 3 ? 1 : 2;
    return ROUVY_SLOTS[Math.max(0, weekNum * 3 + slotIndex - shift)];
  }
  var IRON_BLOCK2_FULLBODY_DAYS = [4, 9, 14, 19, 24, 29, 4, 9, 14, 19, 24, 29];
  var IRON_BLOCK2_SLOTS = IRON_BLOCK2_FULLBODY_DAYS.flatMap((d) => [d, d]);
  function computeIronBlock2FullBody(dateStr, blockStartDate, shift = 0) {
    const daysSince = daysBetween(blockStartDate, dateStr);
    const weekNum = Math.min(IRON_BLOCK2_FULLBODY_DAYS.length - 1, Math.max(0, Math.floor(daysSince / 7)));
    const slot = dayOfWeekISO(dateStr) === 2 ? 0 : 1;
    const dayNum = IRON_BLOCK2_SLOTS[Math.max(0, weekNum * 2 + slot - shift)];
    const dayData = IRON_DAYS[dayNum];
    return `Iron Series Day ${dayNum} \u2014 ${dayData ? dayData.title : "Full Body"} (30 min)`;
  }
  var BLOCK_WEEKS = [6, 12, 9, 6];
  var FITNESS_RESTART_DATE = "2026-11-09";
  var PILATES_RESTART_DATE = "2026-11-12";
  var PILATES_RESTART_INDEX = 10;
  var FITNESS_BLOCK4_JUMP_DATE = "2026-12-21";
  var PILATES_BLOCK4_FIRST_SESSION_DATE = "2026-12-20";
  var PILATES_BLOCK4_START_INDEX = 1;
  var PAUSED_SESSION = "Paused \u2014 on holiday";
  var LONG_PAUSE_DAYS = 14;
  function sortedFitnessPauses(fs) {
    return (fs && fs.pauses || []).filter((p) => p && p.from && p.to && p.to >= p.from).slice().sort((a, b) => a.from.localeCompare(b.from));
  }
  function fitnessPauseIsLong(p) {
    return daysBetween(p.from, p.to) + 1 > LONG_PAUSE_DAYS;
  }
  function fitnessEffectiveDate(dateStr, fs) {
    let offset = 0;
    let seg = 0;
    let pilatesBack = 0;
    let segStart = null;
    let paused = false;
    for (const p of sortedFitnessPauses(fs)) {
      if (dateStr < p.from) break;
      if (!fitnessPauseIsLong(p)) {
        if (dateStr <= p.to) paused = true;
        continue;
      }
      const r = p.resume && p.resume.date;
      if (!r || dateStr < r) {
        return { eff: addDaysISO(p.from, -offset), paused: true, seg, segStart, pilatesBack: 0, holdPending: !r && dateStr > p.to };
      }
      const targetMonday = addDaysISO(fs.startDate, 7 * (p.resume.week || 0));
      offset = daysBetween(targetMonday, mondayOfWeekISO(r));
      segStart = targetMonday;
      seg++;
      pilatesBack = p.resume.pilatesBack || 0;
    }
    const jumpMapped = holidayFitnessMap(FITNESS_BLOCK4_JUMP_DATE).date;
    if (dateStr >= jumpMapped && seg === 0 && !paused) {
      const block4Start = addDaysISO(fs.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      return { eff: addDaysISO(dateStr, -daysBetween(block4Start, jumpMapped)), paused: false, seg: 2, segStart: block4Start, pilatesBack: 0, holdPending: false };
    }
    if (dateStr >= FITNESS_RESTART_DATE && seg === 0 && !paused) {
      const block2Start = addDaysISO(fs.startDate, 7 * BLOCK_WEEKS[0]);
      return { eff: addDaysISO(dateStr, -daysBetween(block2Start, FITNESS_RESTART_DATE)), paused: false, seg: 1, segStart: block2Start, pilatesBack: 0, holdPending: false };
    }
    return { eff: offset ? addDaysISO(dateStr, -offset) : dateStr, paused, seg, segStart, pilatesBack, holdPending: false };
  }
  function fitnessPauseFor(dateStr, fs) {
    for (const p of sortedFitnessPauses(fs)) {
      const long = fitnessPauseIsLong(p);
      const end = long ? p.resume ? addDaysISO(p.resume.date, -1) : "9999-12-31" : p.to;
      if (dateStr >= p.from && dateStr <= end) return { pause: p, long, pending: long && !p.resume && dateStr > p.to };
    }
    return null;
  }
  function fitnessBlockInfo(dateStr, fitnessSettings) {
    const daysSince = Math.max(0, daysBetween(fitnessSettings.startDate, dateStr));
    const weekNum = Math.floor(daysSince / 7) + 1;
    let blockIdx = BLOCK_WEEKS.length - 1;
    let weeksBefore = 0;
    for (let i = 0; i < BLOCK_WEEKS.length; i++) {
      if (weekNum <= weeksBefore + BLOCK_WEEKS[i]) {
        blockIdx = i;
        break;
      }
      weeksBefore += BLOCK_WEEKS[i];
    }
    return { weekNum, blockIdx, dayInBlock: daysSince % 7, block: BLOCKS[blockIdx] };
  }
  var BUILT_IN_FITNESS_PUSHES = ["2026-10-14", "2026-10-29", "2026-10-30", "2026-10-31"];
  function holidayFitnessMap(calendarDate) {
    if (!HOLIDAY || !HOLIDAY.from || !HOLIDAY.to || calendarDate < HOLIDAY.from) return { paused: false, date: calendarDate };
    const shift = 7 * Math.ceil(Math.max(1, daysBetween(HOLIDAY.from, HOLIDAY.to)) / 7);
    const resume = addDaysISO(HOLIDAY.from, shift);
    if (calendarDate < resume) return { paused: true, date: calendarDate, resume };
    return { paused: false, date: addDaysISO(calendarDate, -shift) };
  }
  function fitnessTrackSlot(calendarDate, fs) {
    const hm = holidayFitnessMap(calendarDate);
    if (hm.paused) return null;
    calendarDate = hm.date;
    const { eff: dateStr, paused, seg, segStart, pilatesBack } = fitnessEffectiveDate(calendarDate, fs);
    if (paused) return null;
    const { dayInBlock, block } = fitnessBlockInfo(dateStr, fs);
    const ph = block.days[dayInBlock];
    const dow = dayOfWeekISO(dateStr);
    const mwf = dow === 1 ? 0 : dow === 3 ? 1 : 2;
    const weekIdx = (startDate, max) => {
      const w = Math.floor(daysBetween(startDate, dateStr) / 7);
      return Math.min(max, Math.max(0, w));
    };
    const cyclingStart = addDaysISO(fs.startDate, BLOCK_WEEKS[0] * 7);
    const runningStart = addDaysISO(fs.startDate, (BLOCK_WEEKS[0] + BLOCK_WEEKS[1]) * 7);
    if (ph === "__PILATES_ROTATION__") {
      const n = pilatesSlotNumber(seg >= 1 && calendarDate >= FITNESS_RESTART_DATE ? calendarDate : dateStr);
      return n === null ? null : { track: ph, ordinal: n, label: "Pilates", seg, segStart, pilatesBack, eff: dateStr };
    }
    if (ph === "__PILATES_BLOCK4__") {
      const b4 = addDaysISO(fs.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      return { track: ph, ordinal: Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7)) * 3 + (dow === 2 ? 0 : dow === 4 ? 1 : 2), label: "Pilates", seg, segStart, pilatesBack, eff: dateStr };
    }
    if (ph === "__IRON_BLOCK4__") {
      const b4 = addDaysISO(fs.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      return { track: ph, ordinal: Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7)) * 3 + mwf, label: "Iron Series", seg, segStart, eff: dateStr };
    }
    if (ph === "__CYCLING_BLOCK4__") {
      const b4 = addDaysISO(fs.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      return { track: ph, ordinal: Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7)), label: "cycling", seg, segStart, eff: dateStr };
    }
    if (ph === "__IRON_BLOCK1__") return { track: ph, ordinal: weekIdx(fs.startDate, IRON_BLOCK1_SCHEDULE.length - 1) * 3 + mwf, label: "Iron Series", seg, segStart, eff: dateStr };
    if (ph === "__CYCLING_BLOCK2__") return { track: ph, ordinal: weekIdx(cyclingStart, 11) * 3 + mwf, label: "cycling", seg, segStart, eff: dateStr };
    if (ph === "__IRON_BLOCK2_FULLBODY__") return { track: ph, ordinal: weekIdx(cyclingStart, IRON_BLOCK2_FULLBODY_DAYS.length - 1) * 2 + (dow === 2 ? 0 : 1), label: "Iron Series", seg, segStart, eff: dateStr };
    if (ph === "__C25K_ROTATION__") return { track: ph, ordinal: Math.max(0, Math.floor(daysBetween(runningStart, dateStr) / 7)) * 3 + mwf, label: "running", seg, segStart, eff: dateStr };
    return null;
  }
  function fitnessPushShift(slot, fs) {
    if (!slot) return 0;
    const all = /* @__PURE__ */ new Set([...BUILT_IN_FITNESS_PUSHES, ...fs && fs.pushes || []]);
    let shift = 0;
    all.forEach((d) => {
      const s = fitnessTrackSlot(d, fs);
      if (!s || s.track !== slot.track) return;
      if (s.track === "__CYCLING_BLOCK2__" && s.seg === 0 && slot.seg === 0 && s.eff < GET_FITTER_START && slot.eff >= GET_FITTER_START) return;
      if (s.seg === slot.seg ? s.ordinal < slot.ordinal : s.seg < slot.seg && s.eff < slot.segStart) shift++;
    });
    if (slot.pilatesBack) shift += slot.pilatesBack;
    return shift;
  }
  function nextFitnessSlotDate(dateStr, fs) {
    const here = fitnessTrackSlot(dateStr, fs);
    if (!here) return null;
    for (let i = 1; i <= 21; i++) {
      const d = addDaysISO(dateStr, i);
      const s = fitnessTrackSlot(d, fs);
      if (s && s.track === here.track) return d;
    }
    return null;
  }
  function applyPlanShifts(date, fitnessSettings) {
    let d = date;
    let gap = false;
    for (const sh of fitnessSettings && fitnessSettings.planShifts || []) {
      if (date === sh.from) gap = true;
      else if (date > sh.from) d = addDaysISO(d, -sh.by);
    }
    return { date: d, gap };
  }
  function computeFitnessForDate(calendarDate0, fitnessSettings, fitnessOverrides) {
    const planShift = applyPlanShifts(calendarDate0, fitnessSettings);
    const hm = holidayFitnessMap(planShift.date);
    const calendarDate = hm.date;
    const { eff: dateStr, paused: pausedByPause, seg } = fitnessEffectiveDate(calendarDate, fitnessSettings);
    const paused = pausedByPause || hm.paused;
    const { weekNum, blockIdx, dayInBlock, block } = fitnessBlockInfo(dateStr, fitnessSettings);
    let scheduledSession = block.days[dayInBlock];
    const shift = paused ? 0 : fitnessPushShift(fitnessTrackSlot(calendarDate, fitnessSettings), fitnessSettings);
    if (paused) {
      scheduledSession = PAUSED_SESSION;
    } else if (planShift.gap) {
      scheduledSession = "Rest day: you pushed the plan back a day, so this session moves to tomorrow";
    } else if (scheduledSession === "__PILATES_ROTATION__") {
      scheduledSession = seg >= 1 && calendarDate >= FITNESS_RESTART_DATE ? computePilatesRestartSession(calendarDate, shift) : computePilatesSession(dateStr, shift);
    } else if (scheduledSession === "__PILATES_BLOCK4__") {
      const b4 = addDaysISO(fitnessSettings.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      const dw = dayOfWeekISO(dateStr);
      const ord = Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7)) * 3 + (dw === 2 ? 0 : dw === 4 ? 1 : 2);
      const len = PILATES_BLOCK4_SERIES.length;
      scheduledSession = PILATES_BLOCK4_SERIES[((PILATES_BLOCK4_START_INDEX + ord - shift) % len + len) % len];
    } else if (scheduledSession === "__IRON_BLOCK4__") {
      const b4 = addDaysISO(fitnessSettings.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      const wk = Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7));
      const dw = dayOfWeekISO(dateStr);
      const ord = wk * 3 + (dw === 1 ? 0 : dw === 3 ? 1 : 2);
      const dayNum = ((ord - shift) % 30 + 30) % 30 + 1;
      const dayData = IRON_DAYS[dayNum];
      scheduledSession = `Iron Series Day ${dayNum} \u2014 ${dayData ? dayData.title : "Full Body"} (30 min)`;
    } else if (scheduledSession === "__CYCLING_BLOCK4__") {
      const b4 = addDaysISO(fitnessSettings.startDate, 7 * (BLOCK_WEEKS[0] + BLOCK_WEEKS[1] + BLOCK_WEEKS[2]));
      const wk = Math.max(0, Math.floor(daysBetween(b4, dateStr) / 7));
      const len = ROUVY_RESTART_SLOTS.length;
      scheduledSession = "Cycling \u2014 ROUVY: " + ROUVY_RESTART_SLOTS[((wk - shift) % len + len) % len];
    } else if (scheduledSession === "__C25K_ROTATION__") {
      const runningBlockStartDate = addDaysISO(fitnessSettings.startDate, (BLOCK_WEEKS[0] + BLOCK_WEEKS[1]) * 7);
      scheduledSession = computeC25KSession(dateStr, runningBlockStartDate, shift);
    } else if (scheduledSession === "__IRON_BLOCK1__") {
      scheduledSession = computeIronBlock1Session(dateStr, fitnessSettings.startDate, shift);
    } else if (scheduledSession === "__CYCLING_BLOCK2__") {
      const cyclingBlockStartDate = addDaysISO(fitnessSettings.startDate, BLOCK_WEEKS[0] * 7);
      scheduledSession = computeCyclingBlockSession(dateStr, cyclingBlockStartDate, shift, seg === 0, seg >= 1 && calendarDate >= FITNESS_RESTART_DATE);
    } else if (scheduledSession === "__IRON_BLOCK2_FULLBODY__") {
      const cyclingBlockStartDate = addDaysISO(fitnessSettings.startDate, BLOCK_WEEKS[0] * 7);
      scheduledSession = computeIronBlock2FullBody(dateStr, cyclingBlockStartDate, shift);
    }
    if (calendarDate0 === PILATES_BLOCK4_FIRST_SESSION_DATE && !paused) scheduledSession = PILATES_BLOCK4_SERIES[0];
    const override = fitnessOverrides && fitnessOverrides[calendarDate0];
    return {
      weekNum,
      blockIdx,
      dayInBlock,
      block,
      scheduledSession,
      regularSession: override || scheduledSession,
      isOverridden: !!override,
      isPaused: paused && !override
    };
  }
  var RENPHO_FIELDS = [
    { key: "bmi", label: "BMI", unit: "" },
    { key: "bodyFatMass", label: "Body fat mass", unit: "kg" },
    { key: "musclePct", label: "Muscle %", unit: "%" },
    { key: "skeletalMusclePct", label: "Skeletal muscle %", unit: "%" },
    { key: "skeletalMuscleMass", label: "Skeletal muscle mass", unit: "kg" },
    { key: "bonePct", label: "Bone %", unit: "%" },
    { key: "boneMass", label: "Bone mass", unit: "kg" },
    { key: "proteinPct", label: "Protein %", unit: "%" },
    { key: "proteinMass", label: "Protein mass", unit: "kg" },
    { key: "waterPct", label: "Body water %", unit: "%" },
    { key: "waterMass", label: "Body water mass", unit: "kg" },
    { key: "fatFreeMass", label: "Fat-free mass", unit: "kg" },
    { key: "subcutaneousFatPct", label: "Subcutaneous fat %", unit: "%" },
    { key: "visceralFat", label: "Visceral fat", unit: "" },
    { key: "bmr", label: "BMR", unit: "kcal" },
    { key: "metabolicAge", label: "Metabolic age", unit: "yrs" },
    { key: "whr", label: "Waist-hip ratio", unit: "" },
    { key: "smi", label: "SMI (Skeletal Muscle Index)", unit: "kg/m\xB2" }
  ];
  function todayISO() {
    const d = /* @__PURE__ */ new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  function parseRenphoDate(raw) {
    if (raw === void 0 || raw === null) return null;
    const t = String(raw).replace(/^\uFEFF/, "").replace(/^"|"$/g, "").trim();
    let y, mo, d, m;
    if (m = t.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(?:[ T].*)?$/)) {
      y = +m[1];
      mo = +m[2];
      d = +m[3];
    } else if (m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[ T].*)?$/)) {
      d = +m[1];
      mo = +m[2];
      y = +m[3];
    } else return null;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  function addDaysISO(iso, n) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.toISOString().slice(0, 10);
  }
  function dayOfWeekISO(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  }
  function mondayOfWeekISO(iso) {
    const dow = dayOfWeekISO(iso);
    const offsetToMonday = dow === 0 ? -6 : 1 - dow;
    return addDaysISO(iso, offsetToMonday);
  }
  function fmtDate(iso) {
    const d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
  }
  function daysBetween(a, b) {
    return Math.round((new Date(b) - new Date(a)) / 864e5);
  }
  function rollForwardIncomplete(todos, todayPicks, poolDone, todayStr) {
    const rolledTodos = todos.map((t) => {
      if (t.source === "manual" && !t.done && t.date && t.date < todayStr) {
        return { ...t, date: todayStr, from: t.from || t.date };
      }
      return t;
    });
    const rolledTodayPicks = { ...todayPicks };
    const carriedForward = new Set(rolledTodayPicks[todayStr] || []);
    for (const d of Object.keys(todayPicks)) {
      if (d >= todayStr) continue;
      const doneOnD = new Set(poolDone[d] || []);
      const stillPending = (todayPicks[d] || []).filter((id) => !doneOnD.has(id));
      if (stillPending.length === 0) continue;
      stillPending.forEach((id) => carriedForward.add(id));
      rolledTodayPicks[d] = (todayPicks[d] || []).filter((id) => doneOnD.has(id));
    }
    rolledTodayPicks[todayStr] = Array.from(carriedForward);
    return { rolledTodos, rolledTodayPicks };
  }
  var WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function isRecurringDueOnDate(task, dateISO) {
    if (task.endDate && dateISO > task.endDate) return false;
    if (task.frequency === "daily") {
      return !task.startDate || dateISO >= task.startDate;
    }
    if (task.frequency === "weekly") {
      return dayOfWeekISO(dateISO) === task.dayOfWeek;
    }
    if (task.frequency === "monthly") {
      return parseInt(dateISO.slice(8, 10), 10) === task.dayOfMonth;
    }
    if (task.frequency === "interval-days") {
      const diff = daysBetween(task.anchorDate, dateISO);
      return diff >= 0 && diff % task.intervalDays === 0;
    }
    if (task.frequency === "interval-months") {
      const dom = parseInt(dateISO.slice(8, 10), 10);
      if (dom !== task.dayOfMonth) return false;
      const [ay, am] = task.anchorDate.split("-").map(Number);
      const [dy, dm] = dateISO.split("-").map(Number);
      const diff = dy * 12 + (dm - 1) - (ay * 12 + (am - 1));
      return diff >= 0 && diff % task.intervalMonths === 0;
    }
    return false;
  }
  function dueRecurringTasksForDate(dateISO, recurringTasks, recurringDone) {
    if (holidayOn(dateISO)) return [];
    const done = recurringDone || {};
    if (dateISO > todayISO()) {
      return (recurringTasks || []).filter((t) => isRecurringDueOnDate(t, dateISO) && !(done[dateISO] || []).includes(t.id));
    }
    return (recurringTasks || []).filter((t) => isRecurringTaskOutstanding(t, dateISO, done));
  }
  function mostRecentRuleMatchOnOrBefore(task, dateISO, maxLookbackDays) {
    let d = dateISO;
    for (let i = 0; i < maxLookbackDays; i++) {
      if (task.startDate && d < task.startDate) return null;
      if (holidayOn(d)) return null;
      if (isRecurringDueOnDate(task, d)) return d;
      d = addDaysISO(d, -1);
    }
    return null;
  }
  function recurringRolledFrom(task, dateISO) {
    const sched = mostRecentRuleMatchOnOrBefore(task, dateISO, 400);
    return sched && sched < dateISO ? sched : null;
  }
  function isRecurringTaskOutstanding(task, dateISO, recurringDone) {
    const scheduledDate = mostRecentRuleMatchOnOrBefore(task, dateISO, 400);
    if (!scheduledDate) return false;
    let d = scheduledDate;
    let guard = 0;
    while (d <= dateISO && guard < 400) {
      if ((recurringDone[d] || []).includes(task.id)) return false;
      d = addDaysISO(d, 1);
      guard++;
    }
    return true;
  }
  function describeRecurrence(task) {
    let base = "";
    if (task.frequency === "daily") base = `Every day from ${fmtDate(task.startDate)}`;
    else if (task.frequency === "weekly") base = `Every ${WEEKDAY_NAMES[task.dayOfWeek]}`;
    else if (task.frequency === "monthly") base = `Monthly on the ${ordinal(task.dayOfMonth)}`;
    else if (task.frequency === "interval-days") base = `Every ${task.intervalDays} day${task.intervalDays === 1 ? "" : "s"}, starting ${fmtDate(task.anchorDate)}`;
    else if (task.frequency === "interval-months") base = `Every ${task.intervalMonths} month${task.intervalMonths === 1 ? "" : "s"}, on the ${ordinal(task.dayOfMonth)}`;
    if (task.endDate) base += ` until ${fmtDate(task.endDate)}`;
    return base;
  }
  function ordinal(n) {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function dailyTaskStats(dateISO, todos, todayPicks, poolDone, recurringTasks, recurringDone) {
    const pickedIds = todayPicks[dateISO] || [];
    const poolDoneIds = poolDone[dateISO] || [];
    const poolTotal = pickedIds.length;
    const poolDoneCount = poolDoneIds.filter((id) => pickedIds.includes(id)).length;
    const dayTodos = (todos || []).filter((t) => t.date === dateISO && t.source === "manual");
    const todosTotal = dayTodos.length;
    const todosDoneCount = dayTodos.filter((t) => t.done).length;
    const dueRecurring = dueRecurringTasksForDate(dateISO, recurringTasks, recurringDone);
    const recurDoneIds = recurringDone[dateISO] || [];
    const recurTotal = dueRecurring.length;
    const recurDoneCount = dueRecurring.filter((t) => recurDoneIds.includes(t.id)).length;
    return { total: poolTotal + todosTotal + recurTotal, done: poolDoneCount + todosDoneCount + recurDoneCount };
  }
  function computeTaskStreak(today, todos, todayPicks, poolDone, recurringTasks, recurringDone) {
    let streak = 0;
    let d = today;
    for (let i = 0; i < 400; i++) {
      const { total, done } = dailyTaskStats(d, todos, todayPicks, poolDone, recurringTasks, recurringDone);
      if (total === 0) {
        d = addDaysISO(d, -1);
        continue;
      }
      if (done === total) {
        streak++;
      } else if (d === today) {
      } else {
        break;
      }
      d = addDaysISO(d, -1);
    }
    return streak;
  }
  function computeFocusStreak(today, focusId, focusDone) {
    let streak = 0;
    let d = today;
    for (let i = 0; i < 400; i++) {
      const isDone = (focusDone[d] || []).includes(focusId);
      if (isDone) {
        streak++;
      } else if (d === today) {
      } else {
        break;
      }
      d = addDaysISO(d, -1);
    }
    return streak;
  }
  function focusHeatmapDays(today, focusId, focusDone, numDays) {
    const days = [];
    for (let i = numDays - 1; i >= 0; i--) {
      const d = addDaysISO(today, -i);
      days.push({ date: d, done: (focusDone[d] || []).includes(focusId) });
    }
    return days;
  }
  function backupAgoLabel(iso) {
    if (!iso) return "Never backed up";
    const days = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
    if (days <= 0) return "Backed up today";
    if (days === 1) return "Last backed up 1 day ago";
    return `Last backed up ${days} days ago`;
  }
  function niceTick(v) {
    if (typeof v !== "number" || !isFinite(v)) return v;
    const rounded = Math.round(v * 100) / 100;
    return Number(rounded.toString());
  }
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("storage timeout")), ms))
    ]);
  }
  var DB_NAME = "life-tracker-db";
  var STORE_NAME = "kv";
  var dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }
  function idbGet(key) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result === void 0 ? null : req.result);
      req.onerror = () => reject(req.error);
    }));
  }
  function idbSet(key, value) {
    return openDB().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    }));
  }
  var APP_VERSION = "60 (25 Dec 2026: push the whole plan back a day)";
  var CLEANING_GROUT_MONTHS = [2, 5, 8, 11];
  var CLEANING_NON_GROUT_MONTHS = [1, 3, 4, 6, 7, 9, 10, 12];
  var cleanNth = (dow, from, to, extra = {}) => ({ type: "nth", dow, from, to, ...extra });
  var CLEANING_TASKS = [
    // Monday: kitchen
    { id: "kitchen-detail", area: "Kitchen", text: "Detailed clean: kitchen benches, sink and stovetop", rule: { type: "weekday", dow: [1] } },
    { id: "kitchen-cupboards-out", area: "Kitchen", text: "Kitchen cupboards wiped down (outside)", rule: { type: "weekday", dow: [1] } },
    { id: "microwave", area: "Kitchen", text: "Microwave wiped inside", rule: { type: "weekday", dow: [1] } },
    // Monday + Thursday
    { id: "mop-down", area: "Downstairs", text: "Mop downstairs (includes powder room)", rule: { type: "weekday", dow: [1, 4] } },
    // Tuesday: bathrooms
    { id: "bath-kirsty", area: "Bathrooms", text: "Kirsty's bathroom: mop floor, clean toilet, wipe bench and cupboards, clean shower cubicle", rule: { type: "weekday", dow: [2] } },
    { id: "powder-room", area: "Bathrooms", text: "Powder room: vacuum, clean toilet, clean mirror", rule: { type: "weekday", dow: [2] } },
    // Wednesday: upstairs
    { id: "vac-upstairs", area: "Upstairs", text: "Vacuum upstairs carpet", rule: { type: "weekday", dow: [3] } },
    { id: "stairs", area: "Upstairs", text: "Stairs vacuumed, handrail wiped", rule: { type: "weekday", dow: [3] } },
    { id: "bedroom-linen", area: "Upstairs", text: "Main bedroom: change sheets and towels, dust bedside tables", rule: { type: "weekday", dow: [3] } },
    // Thursday: living areas
    { id: "dust-living", area: "Living areas", text: "Dust TV cabinet, hall table and glass top table", rule: { type: "weekday", dow: [4] } },
    { id: "mirrors", area: "Living areas", text: "Mirrors and glass", rule: { type: "weekday", dow: [4] } },
    // Friday: study, laundry, fortnightly washing
    { id: "study-bench", area: "Study & laundry", text: "Study nook bench wiped", rule: { type: "weekday", dow: [5] } },
    { id: "laundry-bench", area: "Study & laundry", text: "Laundry bench wiped, laundry sink scrubbed", rule: { type: "weekday", dow: [5] } },
    { id: "couch-covers", area: "Living areas", text: "Couch covers washed in the washing machine (Week A)", rule: { type: "fortnight", dow: 5, week: "A" } },
    { id: "deck-spray", area: "Outdoors", text: "Spray down and bio enzyme clean back deck/courtyard (Week A)", rule: { type: "fortnight", dow: 5, week: "A" } },
    { id: "bean-bags", area: "Living areas", text: "Dogs' bean bags washed (Week B)", rule: { type: "fortnight", dow: 5, week: "B" } },
    // Saturday monthly block, by date
    { id: "fridge", area: "Kitchen", text: "Kitchen fridge cleaned", rule: cleanNth(6, 1, 7) },
    { id: "freezer", area: "Kitchen", text: "Freezer organised", rule: cleanNth(6, 1, 7) },
    { id: "dishwasher-filter", area: "Kitchen", text: "Dishwasher filter cleaned", rule: cleanNth(6, 1, 7) },
    { id: "rangehood", area: "Kitchen", text: "Rangehood filters cleaned", rule: cleanNth(6, 1, 7) },
    { id: "pantry-shelves", area: "Butler's pantry", text: "Butler's pantry shelves organised", rule: cleanNth(6, 8, 14) },
    { id: "pantry-detail", area: "Butler's pantry", text: "Butler's pantry detail clean", rule: cleanNth(6, 8, 14) },
    { id: "pantry-fridge", area: "Butler's pantry", text: "Butler's pantry fridge cleaned", rule: cleanNth(6, 8, 14) },
    { id: "skirting-down", area: "Downstairs", text: "Downstairs skirting boards wiped", rule: cleanNth(6, 15, 21) },
    { id: "switches", area: "Downstairs", text: "Power points and light switches wiped", rule: cleanNth(6, 15, 21) },
    { id: "door-handles", area: "Downstairs", text: "Door handles and doors wiped", rule: cleanNth(6, 15, 21) },
    { id: "bar-monthly", area: "Bar", text: "Bar: wipe bench, vacuum, mop, clean out fridge", rule: cleanNth(6, 15, 21) },
    // 22nd-28th block: Saturday normally; in grout months it moves into the week (Wed / Fri before the grout weekend)
    { id: "skirting-up", area: "Upstairs", text: "Upstairs skirting boards wiped", rule: cleanNth(6, 22, 28, { months: CLEANING_NON_GROUT_MONTHS }), ruleAlt: cleanNth(6, 22, 28, { months: CLEANING_GROUT_MONTHS, offset: -3 }) },
    { id: "under-beds", area: "Upstairs", text: "Under the beds (main bedroom and spare room): vacuum and clear out", rule: cleanNth(6, 22, 28, { months: CLEANING_NON_GROUT_MONTHS }), ruleAlt: cleanNth(6, 22, 28, { months: CLEANING_GROUT_MONTHS, offset: -3 }) },
    { id: "washing-machine", area: "Study & laundry", text: "Washing machine clean cycle and seal wipe", rule: cleanNth(6, 22, 28, { months: CLEANING_NON_GROUT_MONTHS }), ruleAlt: cleanNth(6, 22, 28, { months: CLEANING_GROUT_MONTHS, offset: -1 }) },
    { id: "pet-gear", area: "Study & laundry", text: "Dog leads, collars and toys washed", rule: cleanNth(6, 22, 28, { months: CLEANING_NON_GROUT_MONTHS }), ruleAlt: cleanNth(6, 22, 28, { months: CLEANING_GROUT_MONTHS, offset: -1 }) },
    // Every second month: Monday of the 22nd-28th
    { id: "kitchen-clearout", area: "Kitchen", text: "Kitchen cupboards emptied, wiped out and reorganised", rule: cleanNth(1, 22, 28, { months: [2, 4, 6, 8, 10, 12] }) },
    // Quarterly, one job per Sunday. First month (Nov, Feb, May, Aug)
    { id: "oven", area: "Kitchen", text: "Oven clean", rule: cleanNth(0, 1, 7, { months: [11, 2, 5, 8] }) },
    { id: "pantry-cupboards", area: "Butler's pantry", text: "Butler's pantry cupboards organised", rule: cleanNth(0, 8, 14, { months: [11, 2, 5, 8] }) },
    { id: "study-cupboards", area: "Study & laundry", text: "Study nook cupboards cleared", rule: cleanNth(0, 15, 21, { months: [11, 2, 5, 8] }) },
    // Second month (Dec, Mar, Jun, Sep)
    { id: "bar-bottles", area: "Bar", text: "Bar: sort through bottles and glassware", rule: cleanNth(0, 1, 7, { months: [12, 3, 6, 9] }) },
    { id: "ac-filters", area: "Whole house", text: "Air conditioner filters cleaned", rule: cleanNth(0, 8, 14, { months: [12, 3, 6, 9] }) },
    { id: "ceiling-fans", area: "Whole house", text: "Ceiling fans and light fittings dusted", rule: cleanNth(0, 15, 21, { months: [12, 3, 6, 9] }) },
    { id: "curtains", area: "Whole house", text: "Curtains or blinds vacuumed or wiped", rule: cleanNth(0, 22, 28, { months: [12, 3, 6, 9] }) },
    // Third month (Jan, Apr, Jul, Oct)
    { id: "spare-sheets", area: "Upstairs", text: "Spare room: sheets organised", rule: cleanNth(0, 1, 7, { months: [1, 4, 7, 10] }) },
    { id: "sewing-room", area: "Upstairs", text: "Sewing room tidy and vacuum around machines", rule: cleanNth(0, 8, 14, { months: [1, 4, 7, 10] }) },
    { id: "robe-shelves", area: "Upstairs", text: "Walk-in robe shelves wiped", rule: cleanNth(0, 15, 21, { months: [1, 4, 7, 10] }) },
    { id: "laundry-cupboards", area: "Study & laundry", text: "Laundry cupboards organised", rule: cleanNth(0, 22, 28, { months: [1, 4, 7, 10] }) },
    // Added 22 Oct 2026 (both were done that day, so the first scheduled ones are later)
    { id: "coffee-machine", area: "Kitchen", text: "Coffee machine clean: milk frother unit, soak prota filters in coffee residue cleaner", rule: { type: "interval", days: 14, anchor: "2026-10-22" }, start: "2026-10-23" },
    { id: "water-filter", area: "Kitchen", text: "Change water filter", rule: { type: "monthday", day: 22, months: [1, 4, 7, 10] }, start: "2026-10-23" },
    // Once a year, February
    { id: "rugs", area: "Living areas", text: "Rugs steam cleaned (both living areas)", rule: cleanNth(0, 1, 7, { months: [2] }) },
    // Grout weekend: two full days, quarterly
    { id: "grout-1", area: "Downstairs", text: "Grout cleaning, downstairs: day 1 of 2 (nothing else on)", rule: { type: "grout", day: 1 } },
    { id: "grout-2", area: "Downstairs", text: "Grout cleaning, downstairs: day 2 of 2 (nothing else on)", rule: { type: "grout", day: 2 } }
  ];
  var CLEANING_BUILTIN_MOVES = [
    { id: "bean-bags", from: "2026-10-30", to: "2026-10-28" },
    // Away Thu 29 to Sat 31 Oct (home Sun 1 Nov at 1pm): the weekly jobs slide forward.
    ...["mop-down", "dust-living", "mirrors"].map((id) => ({ id, from: "2026-10-29", to: "2026-11-01" })),
    ...["study-bench", "laundry-bench"].map((id) => ({ id, from: "2026-10-30", to: "2026-11-02" })),
    // Away Tue 10 Nov: Tuesday's bathrooms move to Wednesday.
    ...["bath-kirsty", "powder-room"].map((id) => ({ id, from: "2026-11-10", to: "2026-11-11" })),
    { id: "oven", from: "2026-11-01", to: "2026-11-07" },
    ...["pantry-shelves", "pantry-detail", "pantry-fridge"].map((id) => ({ id, from: "2026-11-14", to: "2026-11-13" })),
    { id: "study-cupboards", from: "2026-11-15", to: "2026-11-22" },
    ...["fridge", "freezer", "dishwasher-filter", "rangehood"].map((id) => ({ id, from: "2026-12-05", to: "2026-12-07" })),
    ...["skirting-up", "under-beds"].map((id) => ({ id, from: "2026-11-25", to: null })),
    ...["washing-machine", "pet-gear"].map((id) => ({ id, from: "2026-11-27", to: null }))
  ];
  var CLEANING_OLD_DEFAULT_AWAY = [
    { from: "2026-10-29", to: "2026-11-01" },
    { from: "2026-11-23", to: "2026-12-05" }
  ];
  var CLEANING_DEFAULT_AWAY = [
    { from: "2026-10-29", to: "2026-10-31" },
    { from: "2026-11-10", to: "2026-11-10" },
    { from: "2026-11-23", to: "2026-12-05" }
  ];
  var CLEANING_BASE_FROM = "0000-01-01";
  function cleaningBuildTasks(cfg) {
    const c = cfg || {};
    const edits = c.edits || {};
    const hidden = c.hidden || {};
    const pick = (a, b) => a !== void 0 ? a : b;
    const out = [];
    CLEANING_TASKS.forEach((t) => {
      const e = edits[t.id] || {};
      out.push({
        id: t.id,
        builtin: true,
        edited: !!edits[t.id],
        text: pick(e.text, t.text),
        area: pick(e.area, t.area),
        roll: e.roll,
        hiddenFrom: hidden[t.id] || null,
        rules: [{ from: t.start || CLEANING_BASE_FROM, rule: t.rule, ruleAlt: t.ruleAlt }, ...e.rules || []].sort((x, y) => x.from.localeCompare(y.from))
      });
    });
    (c.custom || []).forEach((t) => out.push({ ...t, builtin: false, edited: false, hiddenFrom: hidden[t.id] || null, rules: t.rules.slice().sort((x, y) => x.from.localeCompare(y.from)) }));
    return out;
  }
  function cleaningRuleAt(task, d) {
    let cur = null;
    for (const r of task.rules) if (r.from <= d) cur = r;
    return cur;
  }
  var ALL_STORAGE_KEYS = [
    "weight-logs",
    "segmental-muscle-logs",
    "fitness-logs",
    "iron-exercise-logs",
    "iron-equipment",
    "iron-substitutions",
    "iron-notes",
    "fitness-settings",
    "fitness-overrides",
    "fitness-change-log",
    "ziip-settings",
    "ziip-done",
    "am-done",
    "pm-done",
    "skin-plan",
    "led-mask-done",
    "led-mask-missed",
    "skin-purchases",
    "time-schedule-settings",
    "morning-template",
    "evening-template",
    "time-schedules",
    "todos",
    "weekly-pool",
    "meals",
    "dismissed-ids",
    "recipes",
    "shopping-list",
    "today-picks",
    "pool-done",
    "icloud-url",
    "daily-order",
    "cors-proxy-url",
    "nutrition-targets",
    "recurring-tasks",
    "recurring-done",
    "recurring-missed",
    "daily-reflections",
    "weekly-reflections",
    "weight-goal",
    "focus-items",
    "focus-done",
    "focus-missed",
    "skin-day-status",
    "appt-attended",
    "general-notes",
    "pool-notes",
    "hidden-tabs",
    "cleaning-done",
    "cleaning-away",
    "cleaning-moves",
    "cleaning-jobs",
    "cleaning-ticks",
    "holiday-pause",
    "ruby-log",
    "ruby-equipment",
    "ruby-weights",
    "yoga-settings",
    "yoga-done",
    "ruby-learning"
  ];
  async function storageRead(key, attempts = 3) {
    let lastError = null;
    for (let i = 0; i < attempts; i++) {
      try {
        const raw = await withTimeout(idbGet(key), 5e3);
        if (raw === null) return { ok: true, found: false, value: null };
        return { ok: true, found: true, value: JSON.parse(raw) };
      } catch (e) {
        lastError = e;
        if (i < attempts - 1) {
          await new Promise((r) => setTimeout(r, 400 * (i + 1)));
        }
      }
    }
    console.error("storage read failed", key, lastError);
    return { ok: false, found: false, value: null, error: lastError };
  }
  async function storageSet(key, value) {
    try {
      await withTimeout(idbSet(key, JSON.stringify(value)), 5e3);
      return true;
    } catch (e) {
      console.error("storage set failed", key, e);
      return false;
    }
  }
  function Card({ children, style }) {
    return /* @__PURE__ */ React.createElement(
      "div",
      {
        style: {
          background: COLORS.card,
          border: `1px solid ${COLORS.line}`,
          borderRadius: 14,
          padding: "16px 18px",
          marginBottom: 14,
          ...style
        }
      },
      children
    );
  }
  function SectionTitle({ children, sub }) {
    return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Georgia, serif", fontSize: 20, color: COLORS.ink, letterSpacing: 0.2 } }, children), sub && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginTop: 2 } }, sub));
  }
  function CollapseHeader({ collapsed, onToggle, children }) {
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: onToggle,
        style: { display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: 0, cursor: "pointer", width: "100%", textAlign: "left" }
      },
      /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft, transform: collapsed ? "rotate(-90deg)" : "none", display: "inline-block", transition: "transform 0.15s" } }, "\u25BE"),
      children
    );
  }
  function Check({ checked, onChange, label, sub }) {
    return /* @__PURE__ */ React.createElement(
      "label",
      {
        style: {
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          padding: "9px 0",
          borderBottom: `1px solid ${COLORS.line}`,
          cursor: "pointer"
        }
      },
      /* @__PURE__ */ React.createElement(
        "input",
        {
          type: "checkbox",
          checked,
          onChange,
          style: { marginTop: 3, width: 16, height: 16, accentColor: COLORS.green, flexShrink: 0 }
        }
      ),
      /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14.5, color: COLORS.ink, textDecoration: checked ? "line-through" : "none", opacity: checked ? 0.55 : 1 } }, label), sub && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 1 } }, sub))
    );
  }
  function Pill({ children, tone = "green" }) {
    const bg = tone === "green" ? COLORS.greenSoft : COLORS.claySoft;
    const fg = tone === "green" ? COLORS.green : COLORS.clay;
    return /* @__PURE__ */ React.createElement("span", { style: { background: bg, color: fg, fontSize: 11.5, fontWeight: 600, padding: "3px 9px", borderRadius: 20, letterSpacing: 0.3 } }, children);
  }
  function TabButton({ active, onClick, children }) {
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick,
        style: {
          flex: 1,
          padding: "10px 4px",
          background: "none",
          border: "none",
          borderBottom: active ? `2px solid ${COLORS.green}` : `2px solid transparent`,
          color: active ? COLORS.green : COLORS.inkSoft,
          fontWeight: active ? 700 : 500,
          fontSize: 12.5,
          cursor: "pointer",
          fontFamily: "inherit"
        }
      },
      children
    );
  }
  function Input(props) {
    return /* @__PURE__ */ React.createElement(
      "input",
      {
        ...props,
        style: {
          border: `1px solid ${COLORS.line}`,
          borderRadius: 8,
          padding: "8px 10px",
          fontSize: 14,
          fontFamily: "inherit",
          color: COLORS.ink,
          background: "#fff",
          ...props.style
        }
      }
    );
  }
  function Select(props) {
    return /* @__PURE__ */ React.createElement(
      "select",
      {
        ...props,
        style: {
          border: `1px solid ${COLORS.line}`,
          borderRadius: 8,
          padding: "8px 10px",
          fontSize: 13.5,
          fontFamily: "inherit",
          color: COLORS.ink,
          background: "#fff",
          ...props.style
        }
      },
      props.children
    );
  }
  function RecipeAutocomplete({ recipes, onSelectRecipe, onSelectCustom, placeholder, style }) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const sorted = [...recipes].sort((a, b) => a.name.localeCompare(b.name));
    const q = query.trim().toLowerCase();
    const matches = q ? sorted.filter((r) => r.name.toLowerCase().includes(q)) : sorted;
    const commitCustom = () => {
      if (onSelectCustom && query.trim()) {
        onSelectCustom(query.trim());
        setQuery("");
        setOpen(false);
      }
    };
    return /* @__PURE__ */ React.createElement("div", { style: { position: "relative", flex: 1, minWidth: 160, ...style } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: placeholder || "Type to search recipes\u2026",
        value: query,
        onChange: (e) => {
          setQuery(e.target.value);
          setOpen(true);
        },
        onFocus: () => setOpen(true),
        onBlur: () => setTimeout(() => setOpen(false), 150),
        onKeyDown: (e) => {
          if (e.key === "Enter" && matches.length === 0) commitCustom();
        },
        style: { width: "100%" }
      }
    ), open && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", zIndex: 5, left: 0, right: 0, border: `1px solid ${COLORS.line}`, borderRadius: 8, background: "#fff", marginTop: 2, maxHeight: 180, overflowY: "auto", boxShadow: "0 2px 8px rgba(0,0,0,0.08)" } }, matches.length === 0 ? query.trim() ? onSelectCustom ? /* @__PURE__ */ React.createElement("button", { onMouseDown: (e) => e.preventDefault(), onClick: commitCustom, style: { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "8px 10px", fontSize: 13, cursor: "pointer", color: COLORS.green } }, '+ Add "', query.trim(), '" as custom item') : /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", fontSize: 12.5, color: COLORS.inkSoft } }, "No matching recipes.") : /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", fontSize: 12.5, color: COLORS.inkSoft } }, "No recipes yet.") : matches.slice(0, 40).map((r) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: r.id,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => {
          onSelectRecipe(r.id);
          setQuery("");
          setOpen(false);
        },
        style: { display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", textAlign: "left", background: "none", border: "none", padding: "8px 10px", fontSize: 13.5, cursor: "pointer", color: COLORS.ink, borderBottom: `1px solid ${COLORS.line}` }
      },
      /* @__PURE__ */ React.createElement("span", null, r.name),
      /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color: COLORS.inkSoft, marginLeft: 8, flexShrink: 0 } }, r.type === "item" ? "ITEM" : "RECIPE")
    ))));
  }
  function BlockPicker({ value, onSelect, taskOptions, placeholder, colorHex }) {
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [expandedGroups, setExpandedGroups] = useState({});
    const displayLabel = value ? value.category === "other" ? value.label : (timeBlockCategoryOf(value.category) || {}).label || "" : "";
    const q = query.trim().toLowerCase();
    const catMatches = TIME_BLOCK_CATEGORIES.filter((c) => !q || c.label.toLowerCase().includes(q));
    const taskMatches = (taskOptions || []).filter((t) => !q || t.text.toLowerCase().includes(q));
    const commitCustom = () => {
      if (query.trim()) {
        onSelect({ category: "other", label: query.trim() });
        setQuery("");
        setOpen(false);
      }
    };
    const pick = (label) => {
      onSelect({ category: "other", label });
      setQuery("");
      setOpen(false);
    };
    const groupOrder = ["To-do list", ...POOL_CATEGORIES.map((c) => c.label), "Uncategorised", "Recurring tasks"];
    const groups = groupOrder.map((label) => ({ label, items: (taskOptions || []).filter((t) => t.groupLabel === label) })).filter((g) => g.items.length > 0);
    return /* @__PURE__ */ React.createElement("div", { style: { position: "relative", flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        value: open ? query : displayLabel,
        placeholder: placeholder || "Search\u2026",
        onFocus: () => {
          setOpen(true);
          setQuery("");
        },
        onChange: (e) => setQuery(e.target.value),
        onBlur: () => setTimeout(() => setOpen(false), 150),
        onKeyDown: (e) => {
          if (e.key === "Enter" && catMatches.length === 0 && taskMatches.length === 0) commitCustom();
        },
        style: { width: "100%", fontSize: 11, padding: "4px 4px", background: "#fff", borderColor: COLORS.line }
      }
    ), open && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", zIndex: 6, left: 0, right: 0, border: `1px solid ${COLORS.line}`, borderRadius: 8, background: "#fff", marginTop: 2, maxHeight: 260, overflowY: "auto", boxShadow: "0 2px 8px rgba(0,0,0,0.08)" } }, !q ? /* @__PURE__ */ React.createElement(React.Fragment, null, groups.map((g) => {
      const isOpen = !!expandedGroups[g.label];
      return /* @__PURE__ */ React.createElement("div", { key: g.label }, /* @__PURE__ */ React.createElement(
        "button",
        {
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => setExpandedGroups({ ...expandedGroups, [g.label]: !isOpen }),
          style: { display: "flex", justifyContent: "space-between", width: "100%", textAlign: "left", background: COLORS.bg, border: "none", padding: "6px 10px", fontSize: 11, fontWeight: 700, color: COLORS.inkSoft, cursor: "pointer" }
        },
        /* @__PURE__ */ React.createElement("span", null, isOpen ? "\u25BE" : "\u25B8", " ", g.label),
        /* @__PURE__ */ React.createElement("span", null, g.items.length)
      ), isOpen && g.items.map((t) => /* @__PURE__ */ React.createElement(
        "button",
        {
          key: t.id,
          onMouseDown: (e) => e.preventDefault(),
          onClick: () => pick(t.text),
          style: { display: "block", width: "100%", textAlign: "left", background: "none", border: "none", padding: "7px 10px 7px 20px", fontSize: 13, cursor: "pointer", color: COLORS.ink, borderBottom: `1px solid ${COLORS.line}` }
        },
        t.text
      )));
    }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: COLORS.inkSoft, fontWeight: 700, padding: "6px 10px", background: COLORS.bg } }, "Categories"), TIME_BLOCK_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: c.key,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => {
          onSelect({ category: c.key, label: "" });
          setQuery("");
          setOpen(false);
        },
        style: { display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", background: "none", border: "none", padding: "7px 10px", fontSize: 13, cursor: "pointer", color: COLORS.ink, borderBottom: `1px solid ${COLORS.line}` }
      },
      /* @__PURE__ */ React.createElement("span", { style: { width: 9, height: 9, borderRadius: 5, background: c.color, flexShrink: 0 } }),
      /* @__PURE__ */ React.createElement("span", null, c.label)
    ))) : /* @__PURE__ */ React.createElement(React.Fragment, null, taskMatches.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: COLORS.inkSoft, fontWeight: 700, padding: "4px 10px", background: COLORS.bg } }, "From your lists"), taskMatches.map((t) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: t.id,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => pick(t.text),
        style: { display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", textAlign: "left", background: "none", border: "none", padding: "7px 10px", fontSize: 13, cursor: "pointer", color: COLORS.ink, borderBottom: `1px solid ${COLORS.line}` }
      },
      /* @__PURE__ */ React.createElement("span", null, t.text),
      /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9.5, fontWeight: 700, color: COLORS.inkSoft, marginLeft: 8, flexShrink: 0 } }, t.groupLabel)
    ))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: COLORS.inkSoft, fontWeight: 700, padding: "4px 10px", background: COLORS.bg } }, "Categories"), catMatches.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 10px", fontSize: 12.5, color: COLORS.inkSoft } }, 'No matches \u2014 press Enter to use "', query.trim(), '" as custom.') : catMatches.map((c) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: c.key,
        onMouseDown: (e) => e.preventDefault(),
        onClick: () => {
          onSelect({ category: c.key, label: "" });
          setQuery("");
          setOpen(false);
        },
        style: { display: "flex", alignItems: "center", gap: 8, width: "100%", textAlign: "left", background: "none", border: "none", padding: "7px 10px", fontSize: 13, cursor: "pointer", color: COLORS.ink, borderBottom: `1px solid ${COLORS.line}` }
      },
      /* @__PURE__ */ React.createElement("span", { style: { width: 9, height: 9, borderRadius: 5, background: c.color, flexShrink: 0 } }),
      /* @__PURE__ */ React.createElement("span", null, c.label)
    )))));
  }
  function Btn({ children, onClick, tone = "green", style, disabled }) {
    const bg = tone === "green" ? COLORS.green : tone === "danger" ? COLORS.danger : "transparent";
    const color = tone === "ghost" ? COLORS.inkSoft : "#fff";
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick,
        disabled,
        style: {
          background: bg,
          color,
          border: tone === "ghost" ? `1px solid ${COLORS.line}` : "none",
          borderRadius: 8,
          padding: "8px 14px",
          fontSize: 13.5,
          fontWeight: 600,
          cursor: disabled ? "default" : "pointer",
          opacity: disabled ? 0.6 : 1,
          fontFamily: "inherit",
          ...style
        }
      },
      children
    );
  }
  function usePersist(loaded, persistFn, key, value) {
    const firstRun = useRef(true);
    useEffect(() => {
      if (!loaded) return;
      if (firstRun.current) {
        firstRun.current = false;
        return;
      }
      persistFn(key, value);
    }, [value, loaded]);
  }
  function App() {
    const [tab, setTab] = useState("today");
    const [loaded, setLoaded] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const [weightLogs, setWeightLogs] = useState([]);
    const [weightGoal, setWeightGoal] = useState(55.7);
    const [segmentalMuscleLogs, setSegmentalMuscleLogs] = useState([]);
    const [fitnessLogs, setFitnessLogs] = useState([]);
    const [ironLogs, setIronLogs] = useState({});
    const [ironEquipment, setIronEquipment] = useState({});
    const [ironSubstitutions, setIronSubstitutions] = useState({});
    const [ironNotes, setIronNotes] = useState({});
    const [fitnessSettings, setFitnessSettings] = useState({ startDate: "2026-08-24", startBlock: 1 });
    const [fitnessOverrides, setFitnessOverrides] = useState({});
    const [fitnessChangeLog, setFitnessChangeLog] = useState([]);
    const [ziipSettings, setZiipSettings] = useState({ startDate: "2026-08-24" });
    const [holiday, setHoliday] = useState(HOLIDAY_DEFAULT);
    HOLIDAY = holiday;
    const [skinPlan, setSkinPlan] = useState(WEEKLY_SKIN_DEFAULT);
    const [ledMaskDone, setLedMaskDone] = useState({});
    const [ledMaskMissed, setLedMaskMissed] = useState({});
    const [skinPurchases, setSkinPurchases] = useState([]);
    const [timeScheduleSettings, setTimeScheduleSettings] = useState({ dayStart: "06:00", dayEnd: "22:00" });
    const [morningTemplate, setMorningTemplate] = useState([]);
    const [eveningTemplate, setEveningTemplate] = useState([]);
    const [timeSchedules, setTimeSchedules] = useState({});
    const [ziipDone, setZiipDone] = useState({});
    const [amDone, setAmDone] = useState({});
    const [pmDone, setPmDone] = useState({});
    const [todos, setTodos] = useState(null);
    const [weeklyPool, setWeeklyPool] = useState([]);
    const [poolNotes, setPoolNotes] = useState({});
    const [nutritionTargets, setNutritionTargets] = useState({ calories: null, protein: null, carbs: null, fat: null });
    const [todayPicks, setTodayPicks] = useState({});
    const [poolDone, setPoolDone] = useState({});
    const [dailyOrder, setDailyOrder] = useState({});
    const [meals, setMeals] = useState({});
    const [recipes, setRecipes] = useState([]);
    const [shoppingList, setShoppingList] = useState(null);
    const [dismissedIds, setDismissedIds] = useState([]);
    const [recurringTasks, setRecurringTasks] = useState([]);
    const [focusItems, setFocusItems] = useState([]);
    const [focusDone, setFocusDone] = useState({});
    const [focusMissed, setFocusMissed] = useState({});
    const [recurringMissed, setRecurringMissed] = useState({});
    const [apptAttended, setApptAttended] = useState({});
    const [generalNotes, setGeneralNotes] = useState([]);
    const [hiddenTabs, setHiddenTabs] = useState([]);
    const [rubyLog, setRubyLog] = useState({});
    const [rubyLearning, setRubyLearning] = useState(RUBY_LEARN_DEFAULT);
    const [rubyEquip, setRubyEquip] = useState({});
    const [rubyWeights, setRubyWeights] = useState([]);
    const [yogaSettings, setYogaSettings] = useState({ start: YOGA_DEFAULT_START });
    const [yogaDone, setYogaDone] = useState({});
    const [cleaningDone, setCleaningDone] = useState({});
    const [cleaningAway, setCleaningAway] = useState(CLEANING_DEFAULT_AWAY);
    const [cleaningMoves, setCleaningMoves] = useState([]);
    const [cleaningTicks, setCleaningTicks] = useState({});
    const [cleaningJobsCfg, setCleaningJobsCfg] = useState({ custom: [], edits: {}, hidden: {} });
    const [skinDayStatus, setSkinDayStatus] = useState({});
    const [recurringDone, setRecurringDone] = useState({});
    const [weeklyReflections, setWeeklyReflections] = useState({});
    const [lastBackupAt, setLastBackupAt] = useState(null);
    const [icloudUrl, setIcloudUrl] = useState("");
    const [icloudUrlInput, setIcloudUrlInput] = useState("");
    const [icloudStatus, setIcloudStatus] = useState("disconnected");
    const [icloudError, setIcloudError] = useState("");
    const [icloudLastSync, setIcloudLastSync] = useState(null);
    const [corsProxyUrl, setCorsProxyUrl] = useState("");
    const [corsProxyUrlInput, setCorsProxyUrlInput] = useState("");
    const syncIcloudCalendar = async (urlOverride) => {
      const rawUrl = urlOverride || icloudUrl;
      if (!rawUrl) {
        setIcloudError("Paste your iCloud public calendar link first.");
        return;
      }
      const httpsUrl = rawUrl.replace(/^webcal:\/\//i, "https://");
      const cacheBust = `_ts=${Date.now()}`;
      const fetchUrl = corsProxyUrl ? `${corsProxyUrl}${corsProxyUrl.includes("?") ? "&" : "?"}url=${encodeURIComponent(httpsUrl)}&${cacheBust}` : `${httpsUrl}${httpsUrl.includes("?") ? "&" : "?"}${cacheBust}`;
      setIcloudStatus("syncing");
      setIcloudError("");
      try {
        const res = await fetch(fetchUrl, { cache: "no-store" });
        if (!res.ok) throw new Error(`iCloud returned ${res.status}. If this persists, your browser may be blocking cross-site calendar requests (CORS) \u2014 let me know and we'll switch approach.`);
        const text = await res.text();
        const todayStr = todayISO();
        const maxDateStr = new Date(Date.now() + 60 * 24 * 60 * 60 * 1e3).toISOString().slice(0, 10);
        const events = parseICS(text, todayStr, maxDateStr);
        const items = events.filter((ev) => ev.date && ev.date >= todayStr && ev.date <= maxDateStr).map((ev) => {
          const hasEnd = ev.endTime && (!ev.endDate || ev.endDate === ev.date);
          const timePart = ev.time ? hasEnd ? `${ev.time}-${ev.endTime}` : ev.time : null;
          const text2 = timePart ? `${timePart} \u2014 ${ev.summary || "(untitled)"}` : ev.summary || "(untitled)";
          const idBase = ev.uid ? `${ev.uid}-${ev.date}` : `${ev.date}-${ev.summary || ""}`;
          return { id: "ical-" + idBase, date: ev.date, text: text2, source: "calendar-live", done: false };
        });
        setTodos((prev) => {
          const withoutOldIcal = (prev || []).filter((t) => t.source !== "calendar-live");
          return [...withoutOldIcal, ...items];
        });
        setIcloudStatus("connected");
        setIcloudLastSync((/* @__PURE__ */ new Date()).toISOString());
      } catch (e) {
        setIcloudStatus("error");
        const msg = e && e.message ? e.message : String(e);
        setIcloudError(msg.includes("Failed to fetch") ? "Couldn't reach iCloud \u2014 this is a confirmed CORS restriction. Set up the proxy below to fix this." : msg);
      }
    };
    const saveIcloudUrl = () => {
      if (!icloudUrlInput.trim()) return;
      setIcloudUrl(icloudUrlInput.trim());
      syncIcloudCalendar(icloudUrlInput.trim());
    };
    const saveCorsProxyUrl = () => {
      setCorsProxyUrl(corsProxyUrlInput.trim());
      if (icloudUrl) syncIcloudCalendar(icloudUrl);
    };
    const [loadError, setLoadError] = useState(false);
    const [loadAttempt, setLoadAttempt] = useState(0);
    useEffect(() => {
      let cancelled = false;
      (async () => {
        setLoaded(false);
        setLoadError(false);
        const readOrMissing = async (key) => {
          const result = await storageRead(key, 3);
          if (!result.ok) throw new Error(`Could not read ${key}`);
          return result;
        };
        try {
          const todosR = await readOrMissing("todos");
          const poolR = await readOrMissing("weekly-pool");
          const dismissedR = await readOrMissing("dismissed-ids");
          const recurringTasksR = await readOrMissing("recurring-tasks");
          const focusItemsR = await readOrMissing("focus-items");
          const focusDoneR = await readOrMissing("focus-done");
          const focusMissedR = await readOrMissing("focus-missed");
          const recurringMissedR = await readOrMissing("recurring-missed");
          const apptAttendedR = await readOrMissing("appt-attended");
          const generalNotesR = await readOrMissing("general-notes");
          const poolNotesR = await readOrMissing("pool-notes");
          const hiddenTabsR = await readOrMissing("hidden-tabs");
          const rubyLogR = await readOrMissing("ruby-log");
          const rubyLearningR = await readOrMissing("ruby-learning");
          const rubyEquipR = await readOrMissing("ruby-equipment");
          const rubyWeightsR = await readOrMissing("ruby-weights");
          const yogaSettingsR = await readOrMissing("yoga-settings");
          const yogaDoneR = await readOrMissing("yoga-done");
          const cleaningDoneR = await readOrMissing("cleaning-done");
          const cleaningAwayR = await readOrMissing("cleaning-away");
          const cleaningMovesR = await readOrMissing("cleaning-moves");
          const cleaningTicksR = await readOrMissing("cleaning-ticks");
          const cleaningJobsR = await readOrMissing("cleaning-jobs");
          const skinDayStatusR = await readOrMissing("skin-day-status");
          const recurringDoneR = await readOrMissing("recurring-done");
          const weeklyReflectionsR = await readOrMissing("weekly-reflections");
          const todayPicksR = await readOrMissing("today-picks");
          const poolDoneR = await readOrMissing("pool-done");
          const dailyOrderR = await readOrMissing("daily-order");
          const icloudUrlR = await readOrMissing("icloud-url");
          const corsProxyUrlR = await readOrMissing("cors-proxy-url");
          const nutritionTargetsR = await readOrMissing("nutrition-targets");
          const lastBackupAtR = await readOrMissing("last-backup-at");
          const weightLogsR = await readOrMissing("weight-logs");
          const weightGoalR = await readOrMissing("weight-goal");
          const segmentalMuscleLogsR = await readOrMissing("segmental-muscle-logs");
          const fitnessLogsR = await readOrMissing("fitness-logs");
          const ironLogsR = await readOrMissing("iron-exercise-logs");
          const ironEquipmentR = await readOrMissing("iron-equipment");
          const ironSubstitutionsR = await readOrMissing("iron-substitutions");
          const ironNotesR = await readOrMissing("iron-notes");
          const fitnessSettingsR = await readOrMissing("fitness-settings");
          const fitnessOverridesR = await readOrMissing("fitness-overrides");
          const fitnessChangeLogR = await readOrMissing("fitness-change-log");
          const ziipSettingsR = await readOrMissing("ziip-settings");
          const holidayR = await readOrMissing("holiday-pause");
          const skinPlanR = await readOrMissing("skin-plan");
          const ledMaskDoneR = await readOrMissing("led-mask-done");
          const skinPurchasesR = await readOrMissing("skin-purchases");
          const timeScheduleSettingsR = await readOrMissing("time-schedule-settings");
          const morningTemplateR = await readOrMissing("morning-template");
          const eveningTemplateR = await readOrMissing("evening-template");
          const timeSchedulesR = await readOrMissing("time-schedules");
          const ziipDoneR = await readOrMissing("ziip-done");
          const amDoneR = await readOrMissing("am-done");
          const pmDoneR = await readOrMissing("pm-done");
          const mealsR = await readOrMissing("meals");
          const recipesR = await readOrMissing("recipes");
          const shoppingListR = await readOrMissing("shopping-list");
          if (cancelled) return;
          const dismissedIdsV = dismissedR.found ? dismissedR.value : [];
          const seededTodos = todosR.found ? todosR.value : null;
          const poolLoaded = poolR.found ? poolR.value : null;
          setWeightLogs(weightLogsR.found ? weightLogsR.value : []);
          setWeightGoal(weightGoalR.found ? weightGoalR.value : 55.7);
          setSegmentalMuscleLogs(segmentalMuscleLogsR.found ? segmentalMuscleLogsR.value : []);
          setFitnessLogs(fitnessLogsR.found ? fitnessLogsR.value : []);
          setIronLogs(ironLogsR.found ? ironLogsR.value : {});
          setIronEquipment(ironEquipmentR.found ? ironEquipmentR.value : {});
          setIronSubstitutions(ironSubstitutionsR.found ? ironSubstitutionsR.value : {});
          setIronNotes(ironNotesR.found ? ironNotesR.value : {});
          setFitnessSettings(fitnessSettingsR.found ? fitnessSettingsR.value : { startDate: "2026-08-24", startBlock: 1 });
          setFitnessOverrides(fitnessOverridesR.found ? fitnessOverridesR.value : {});
          setFitnessChangeLog(fitnessChangeLogR.found ? fitnessChangeLogR.value : []);
          setZiipSettings(ziipSettingsR.found ? ziipSettingsR.value : { startDate: "2026-08-24" });
          setHoliday(holidayR.found ? holidayR.value : HOLIDAY_DEFAULT);
          setSkinPlan(skinPlanR.found ? skinPlanR.value : WEEKLY_SKIN_DEFAULT);
          setLedMaskDone(ledMaskDoneR.found ? ledMaskDoneR.value : {});
          setSkinPurchases(skinPurchasesR.found ? skinPurchasesR.value : []);
          setTimeScheduleSettings(timeScheduleSettingsR.found ? timeScheduleSettingsR.value : { dayStart: "06:00", dayEnd: "22:00" });
          setMorningTemplate(morningTemplateR.found ? morningTemplateR.value : []);
          setEveningTemplate(eveningTemplateR.found ? eveningTemplateR.value : []);
          setTimeSchedules(timeSchedulesR.found ? timeSchedulesR.value : {});
          setZiipDone(ziipDoneR.found ? ziipDoneR.value : {});
          setAmDone(amDoneR.found ? amDoneR.value : {});
          setPmDone(pmDoneR.found ? pmDoneR.value : {});
          setRecurringTasks(recurringTasksR.found ? recurringTasksR.value : []);
          setFocusItems(focusItemsR.found ? focusItemsR.value : []);
          setFocusDone(focusDoneR.found ? focusDoneR.value : {});
          setFocusMissed(focusMissedR.found ? focusMissedR.value : {});
          setRecurringMissed(recurringMissedR.found ? recurringMissedR.value : {});
          setApptAttended(apptAttendedR.found ? apptAttendedR.value : {});
          setGeneralNotes(generalNotesR.found ? generalNotesR.value : []);
          setPoolNotes(poolNotesR.found && poolNotesR.value ? poolNotesR.value : {});
          setHiddenTabs(hiddenTabsR.found && Array.isArray(hiddenTabsR.value) ? hiddenTabsR.value : []);
          setRubyLog(rubyLogR.found && rubyLogR.value && typeof rubyLogR.value === "object" ? rubyLogR.value : {});
          setYogaSettings(yogaSettingsR.found && yogaSettingsR.value && yogaSettingsR.value.start ? yogaSettingsR.value : { start: YOGA_DEFAULT_START });
          setRubyLearning(rubyLearningR.found && rubyLearningR.value && rubyLearningR.value.idx ? { on: rubyLearningR.value.on !== false, idx: { ...RUBY_LEARN_DEFAULT.idx, ...rubyLearningR.value.idx } } : RUBY_LEARN_DEFAULT);
          setYogaDone(yogaDoneR.found && yogaDoneR.value && typeof yogaDoneR.value === "object" ? yogaDoneR.value : {});
          setRubyWeights(rubyWeightsR.found && Array.isArray(rubyWeightsR.value) ? rubyWeightsR.value : []);
          setRubyEquip(rubyEquipR.found && rubyEquipR.value && typeof rubyEquipR.value === "object" ? rubyEquipR.value : {});
          setCleaningDone(cleaningDoneR.found && cleaningDoneR.value && typeof cleaningDoneR.value === "object" ? cleaningDoneR.value : {});
          setCleaningAway(cleaningAwayR.found && Array.isArray(cleaningAwayR.value) ? JSON.stringify(cleaningAwayR.value) === JSON.stringify(CLEANING_OLD_DEFAULT_AWAY) ? CLEANING_DEFAULT_AWAY : cleaningAwayR.value : CLEANING_DEFAULT_AWAY);
          setCleaningMoves(cleaningMovesR.found && Array.isArray(cleaningMovesR.value) ? cleaningMovesR.value : []);
          setCleaningTicks(cleaningTicksR.found && cleaningTicksR.value && typeof cleaningTicksR.value === "object" ? cleaningTicksR.value : {});
          setCleaningJobsCfg(cleaningJobsR.found && cleaningJobsR.value && typeof cleaningJobsR.value === "object" ? { custom: Array.isArray(cleaningJobsR.value.custom) ? cleaningJobsR.value.custom : [], edits: cleaningJobsR.value.edits || {}, hidden: cleaningJobsR.value.hidden || {} } : { custom: [], edits: {}, hidden: {} });
          setSkinDayStatus(skinDayStatusR.found ? skinDayStatusR.value : {});
          setRecurringDone(recurringDoneR.found ? recurringDoneR.value : {});
          setWeeklyReflections(weeklyReflectionsR.found ? weeklyReflectionsR.value : {});
          const baseTodos = seededTodos !== null ? seededTodos : [];
          const todayStr = todayISO();
          const todayPicksV = todayPicksR.found ? todayPicksR.value : {};
          const poolDoneV = poolDoneR.found ? poolDoneR.value : {};
          const { rolledTodos, rolledTodayPicks } = rollForwardIncomplete(baseTodos, todayPicksV, poolDoneV, todayStr);
          setTodos(rolledTodos);
          const basePool = poolLoaded !== null ? poolLoaded : EXTRA_SEED.map((e) => ({ id: e.id, text: e.text })).filter((e) => !dismissedIdsV.includes(e.id));
          setWeeklyPool(basePool);
          setMeals(mealsR.found ? sanitizeMealsExtraLogs(mealsR.value) : {});
          setDismissedIds(dismissedIdsV);
          setRecipes(recipesR.found ? sanitizeRecipes(recipesR.value) : RECIPE_SEED);
          setShoppingList(shoppingListR.found ? shoppingListR.value : null);
          setTodayPicks(rolledTodayPicks);
          setPoolDone(poolDoneV);
          setDailyOrder(dailyOrderR.found ? dailyOrderR.value : {});
          if (icloudUrlR.found && icloudUrlR.value) {
            setIcloudUrl(icloudUrlR.value);
            setIcloudUrlInput(icloudUrlR.value);
          }
          if (corsProxyUrlR.found && corsProxyUrlR.value) {
            setCorsProxyUrl(corsProxyUrlR.value);
            setCorsProxyUrlInput(corsProxyUrlR.value);
          }
          if (nutritionTargetsR.found && nutritionTargetsR.value) setNutritionTargets(sanitizeNutritionTargets(nutritionTargetsR.value));
          setLastBackupAt(lastBackupAtR.found ? lastBackupAtR.value : null);
          setLoaded(true);
        } catch (e) {
          console.error("Startup storage load failed", e);
          if (!cancelled) {
            setLoadError(true);
            setLoaded(false);
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [loadAttempt]);
    const todosRef = useRef(todos);
    useEffect(() => {
      todosRef.current = todos;
    }, [todos]);
    const todayPicksRef = useRef(todayPicks);
    useEffect(() => {
      todayPicksRef.current = todayPicks;
    }, [todayPicks]);
    const poolDoneRef = useRef(poolDone);
    useEffect(() => {
      poolDoneRef.current = poolDone;
    }, [poolDone]);
    const lastSeenDateRef = useRef(todayISO());
    useEffect(() => {
      if (!loaded) return;
      const checkDateChange = () => {
        if (document.visibilityState !== "visible") return;
        const nowStr = todayISO();
        if (nowStr === lastSeenDateRef.current) return;
        lastSeenDateRef.current = nowStr;
        const { rolledTodos, rolledTodayPicks } = rollForwardIncomplete(todosRef.current || [], todayPicksRef.current || {}, poolDoneRef.current || {}, nowStr);
        setTodos(rolledTodos);
        setTodayPicks(rolledTodayPicks);
      };
      document.addEventListener("visibilitychange", checkDateChange);
      window.addEventListener("focus", checkDateChange);
      return () => {
        document.removeEventListener("visibilitychange", checkDateChange);
        window.removeEventListener("focus", checkDateChange);
      };
    }, [loaded]);
    const saveChainRef = useRef(Promise.resolve());
    const pendingWritesRef = useRef(0);
    const [savingCount, setSavingCount] = useState(0);
    const persist = useCallback((key, value) => {
      const snapshot = JSON.parse(JSON.stringify(value));
      pendingWritesRef.current += 1;
      setSavingCount(pendingWritesRef.current);
      const runSave = async () => {
        let ok = await storageSet(key, snapshot);
        if (!ok) {
          await new Promise((r) => setTimeout(r, 1200));
          ok = await storageSet(key, snapshot);
        }
        setSaveError(!ok);
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
        setSavingCount(pendingWritesRef.current);
      };
      saveChainRef.current = saveChainRef.current.then(runSave, runSave);
    }, []);
    const retryAllSaves = () => {
      setSaveError(false);
      persist("weight-logs", weightLogs);
      persist("fitness-logs", fitnessLogs);
      persist("iron-exercise-logs", ironLogs);
      persist("iron-equipment", ironEquipment);
      persist("fitness-settings", fitnessSettings);
      persist("ziip-settings", ziipSettings);
      persist("holiday-pause", holiday);
      persist("ziip-done", ziipDone);
      persist("ruby-log", rubyLog);
      persist("ruby-learning", rubyLearning);
      persist("ruby-equipment", rubyEquip);
      persist("ruby-weights", rubyWeights);
      persist("yoga-settings", yogaSettings);
      persist("yoga-done", yogaDone);
      persist("am-done", amDone);
      persist("pm-done", pmDone);
      if (todos) persist("todos", todos);
      persist("meals", meals);
      persist("dismissed-ids", dismissedIds);
      persist("weekly-pool", weeklyPool);
      persist("pool-notes", poolNotes);
      persist("today-picks", todayPicks);
      persist("pool-done", poolDone);
      persist("daily-order", dailyOrder);
      if (icloudUrl) persist("icloud-url", icloudUrl);
      if (corsProxyUrl) persist("cors-proxy-url", corsProxyUrl);
      persist("recipes", recipes);
      if (shoppingList) persist("shopping-list", shoppingList);
    };
    const exportBackup = async () => {
      const data = {};
      for (const key of ALL_STORAGE_KEYS) {
        const result = await storageRead(key, 1);
        if (result.found) data[key] = result.value;
      }
      const payload = { exportedAt: (/* @__PURE__ */ new Date()).toISOString(), data };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `life-tracker-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      const stamp = (/* @__PURE__ */ new Date()).toISOString();
      setLastBackupAt(stamp);
      persist("last-backup-at", stamp);
    };
    const [importMessage, setImportMessage] = useState("");
    const importBackup = async (file) => {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const data = parsed.data || parsed;
        for (const key of ALL_STORAGE_KEYS) {
          if (data[key] === void 0) continue;
          if (key === "weight-logs" && Array.isArray(data[key])) {
            const currentResult = await storageRead(key, 1);
            const current = (currentResult.found ? currentResult.value : []).map(migrateLogEntry);
            const incoming = data[key].map(migrateLogEntry);
            const incomingById = {};
            incoming.forEach((e) => {
              incomingById[e.id] = e;
            });
            const { result } = applySourceImport(current, incomingById);
            await storageSet(key, result);
          } else {
            await storageSet(key, data[key]);
          }
        }
        const importedExportedAt = parsed && typeof parsed.exportedAt === "string" ? parsed.exportedAt : null;
        if (importedExportedAt && !isNaN(new Date(importedExportedAt).getTime())) {
          const currentStamp = lastBackupAt ? new Date(lastBackupAt).getTime() : -Infinity;
          const importedStamp = new Date(importedExportedAt).getTime();
          if (importedStamp > currentStamp) {
            setLastBackupAt(importedExportedAt);
            persist("last-backup-at", importedExportedAt);
          }
        }
        setImportMessage("Backup imported \u2014 reloading\u2026");
        setTimeout(() => setLoadAttempt((n) => n + 1), 800);
        setTimeout(() => setImportMessage(""), 4e3);
      } catch (e) {
        setImportMessage("Couldn't read that file \u2014 is it a backup exported from this tracker?");
      }
    };
    usePersist(loaded, persist, "weight-logs", weightLogs);
    usePersist(loaded, persist, "weight-goal", weightGoal);
    usePersist(loaded, persist, "segmental-muscle-logs", segmentalMuscleLogs);
    usePersist(loaded, persist, "fitness-logs", fitnessLogs);
    usePersist(loaded, persist, "iron-exercise-logs", ironLogs);
    usePersist(loaded, persist, "iron-equipment", ironEquipment);
    usePersist(loaded, persist, "iron-substitutions", ironSubstitutions);
    usePersist(loaded, persist, "iron-notes", ironNotes);
    usePersist(loaded, persist, "fitness-settings", fitnessSettings);
    usePersist(loaded, persist, "fitness-overrides", fitnessOverrides);
    usePersist(loaded, persist, "fitness-change-log", fitnessChangeLog);
    usePersist(loaded, persist, "ziip-settings", ziipSettings);
    usePersist(loaded, persist, "skin-plan", skinPlan);
    usePersist(loaded, persist, "led-mask-done", ledMaskDone);
    usePersist(loaded, persist, "skin-purchases", skinPurchases);
    usePersist(loaded, persist, "time-schedule-settings", timeScheduleSettings);
    usePersist(loaded, persist, "morning-template", morningTemplate);
    usePersist(loaded, persist, "evening-template", eveningTemplate);
    usePersist(loaded, persist, "time-schedules", timeSchedules);
    usePersist(loaded, persist, "ziip-done", ziipDone);
    usePersist(loaded, persist, "am-done", amDone);
    usePersist(loaded, persist, "pm-done", pmDone);
    usePersist(loaded && !!todos, persist, "todos", todos);
    usePersist(loaded, persist, "meals", meals);
    usePersist(loaded, persist, "dismissed-ids", dismissedIds);
    usePersist(loaded, persist, "recurring-tasks", recurringTasks);
    usePersist(loaded, persist, "focus-items", focusItems);
    usePersist(loaded, persist, "focus-done", focusDone);
    usePersist(loaded, persist, "focus-missed", focusMissed);
    usePersist(loaded, persist, "recurring-missed", recurringMissed);
    usePersist(loaded, persist, "appt-attended", apptAttended);
    usePersist(loaded, persist, "general-notes", generalNotes);
    usePersist(loaded, persist, "pool-notes", poolNotes);
    usePersist(loaded, persist, "hidden-tabs", hiddenTabs);
    usePersist(loaded, persist, "ruby-log", rubyLog);
    usePersist(loaded, persist, "ruby-learning", rubyLearning);
    usePersist(loaded, persist, "ruby-equipment", rubyEquip);
    usePersist(loaded, persist, "ruby-weights", rubyWeights);
    usePersist(loaded, persist, "yoga-settings", yogaSettings);
    usePersist(loaded, persist, "yoga-done", yogaDone);
    const cleaning = { done: cleaningDone, setDone: setCleaningDone, away: cleaningAway, setAway: setCleaningAway, moves: cleaningMoves, setMoves: setCleaningMoves, ticks: cleaningTicks, setTicks: setCleaningTicks, jobsCfg: cleaningJobsCfg, setJobsCfg: setCleaningJobsCfg, allTasks: cleaningBuildTasks(cleaningJobsCfg) };
    usePersist(loaded, persist, "cleaning-done", cleaningDone);
    usePersist(loaded, persist, "cleaning-away", cleaningAway);
    usePersist(loaded, persist, "holiday-pause", holiday);
    usePersist(loaded, persist, "cleaning-moves", cleaningMoves);
    usePersist(loaded, persist, "cleaning-ticks", cleaningTicks);
    usePersist(loaded, persist, "cleaning-jobs", cleaningJobsCfg);
    usePersist(loaded, persist, "skin-day-status", skinDayStatus);
    usePersist(loaded, persist, "recurring-done", recurringDone);
    usePersist(loaded, persist, "weekly-reflections", weeklyReflections);
    usePersist(loaded, persist, "weekly-pool", weeklyPool);
    usePersist(loaded, persist, "nutrition-targets", nutritionTargets);
    usePersist(loaded, persist, "today-picks", todayPicks);
    usePersist(loaded, persist, "pool-done", poolDone);
    usePersist(loaded, persist, "daily-order", dailyOrder);
    usePersist(loaded, persist, "icloud-url", icloudUrl);
    usePersist(loaded, persist, "cors-proxy-url", corsProxyUrl);
    usePersist(loaded, persist, "last-backup-at", lastBackupAt);
    usePersist(loaded, persist, "recipes", recipes);
    usePersist(loaded && !!shoppingList, persist, "shopping-list", shoppingList);
    const today = todayISO();
    const [viewDate, setViewDate] = useState(today);
    const isRetreatDay = RETREAT_DATES.includes(today);
    const { ziipDayIdx, ziipToday, ziipPlanName, ziipPlanLength } = computeZiipForDate(today, ziipSettings, ziipDone);
    const { weekNum, blockIdx, dayInBlock, block, regularSession } = computeFitnessForDate(today, fitnessSettings, fitnessOverrides);
    if (!loaded) {
      return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", background: COLORS.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", color: COLORS.inkSoft, padding: 24 } }, loadError ? /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 420, textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Georgia, serif", fontSize: 22, color: COLORS.ink, marginBottom: 10 } }, "Couldn't load your saved tracker data"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, lineHeight: 1.5, marginBottom: 16 } }, "The tracker has not substituted old/default data. Retry the storage read before continuing."), /* @__PURE__ */ React.createElement(Btn, { onClick: () => setLoadAttempt((n) => n + 1) }, "Retry loading")) : /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Georgia, serif" } }, "Loading saved data\u2026"));
    }
    return /* @__PURE__ */ React.createElement("div", { style: { minHeight: "100vh", background: COLORS.bg, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", paddingBottom: 40 } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 640, margin: "0 auto", padding: "20px 16px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 4 } }, /* @__PURE__ */ React.createElement("div", { style: { fontFamily: "Georgia, serif", fontSize: 26, color: COLORS.ink } }, "Kirsty"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 700, color: COLORS.ink } }, fmtDate(today)), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setTab("settings"),
        title: "Settings",
        style: {
          background: tab === "settings" ? COLORS.green : "none",
          border: `1px solid ${tab === "settings" ? COLORS.green : COLORS.line}`,
          borderRadius: 999,
          width: 30,
          height: 30,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          fontSize: 15,
          lineHeight: 1,
          color: tab === "settings" ? "#fff" : COLORS.inkSoft,
          padding: 0
        }
      },
      "\u2699"
    ))), /* @__PURE__ */ React.createElement("div", { style: { height: 2, background: COLORS.gold, width: 40, marginBottom: 10, opacity: 0.6 } }), saveError && /* @__PURE__ */ React.createElement("div", { style: { background: COLORS.danger, color: "#fff", borderRadius: 10, padding: "10px 14px", marginBottom: 14, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 600 } }, "\u26A0 A change didn't save \u2014 check your connection"), /* @__PURE__ */ React.createElement("button", { onClick: retryAllSaves, style: { background: "#fff", color: COLORS.danger, border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" } }, "Retry now")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", borderBottom: `1px solid ${COLORS.line}`, marginBottom: 16, overflowX: "auto" } }, /* @__PURE__ */ React.createElement(TabButton, { active: tab === "today", onClick: () => setTab("today") }, "Glance"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "week", onClick: () => setTab("week") }, "Week"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "meals", onClick: () => setTab("meals") }, "Meals"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "weight", onClick: () => setTab("weight") }, "Weight"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "todo", onClick: () => setTab("todo") }, "To-Do"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "cleaning", onClick: () => setTab("cleaning") }, "Cleaning"), /* @__PURE__ */ React.createElement(TabButton, { active: tab === "ruby", onClick: () => setTab("ruby") }, "Ruby"), (!hiddenTabs.includes("fitness") || tab === "fitness") && /* @__PURE__ */ React.createElement(TabButton, { active: tab === "fitness", onClick: () => setTab("fitness") }, "Fitness"), (!hiddenTabs.includes("skin") || tab === "skin") && /* @__PURE__ */ React.createElement(TabButton, { active: tab === "skin", onClick: () => setTab("skin") }, "Skin")), tab === "today" && /* @__PURE__ */ React.createElement(
      TodayTab,
      {
        setYogaSettings,
        yogaSettings,
        yogaDone,
        setYogaDone,
        rubyLog,
        rubyLearning,
        setRubyLog,
        cleaning,
        today,
        viewDate,
        setViewDate,
        fitnessSettings,
        setFitnessSettings,
        fitnessOverrides,
        fitnessLogs,
        setFitnessLogs,
        ziipSettings,
        setZiipSettings,
        ziipDone,
        setZiipDone,
        skinPlan,
        ledMaskDone,
        setLedMaskDone,
        todos,
        setTodos,
        weeklyPool,
        todayPicks,
        setTodayPicks,
        poolDone,
        setPoolDone,
        dailyOrder,
        setDailyOrder,
        recurringTasks,
        recurringDone,
        setRecurringDone,
        focusItems,
        setFocusItems,
        focusDone,
        setFocusDone,
        focusMissed,
        setFocusMissed,
        recurringMissed,
        setRecurringMissed,
        apptAttended,
        setApptAttended,
        generalNotes,
        setGeneralNotes,
        skinDayStatus,
        setSkinDayStatus,
        setWeeklyPool,
        timeScheduleSettings,
        setTimeScheduleSettings,
        morningTemplate,
        setMorningTemplate,
        eveningTemplate,
        setEveningTemplate,
        timeSchedules,
        setTimeSchedules,
        setTab
      }
    ), tab === "week" && /* @__PURE__ */ React.createElement(
      WeekTab,
      {
        rubyLearning,
        yogaSettings,
        yogaDone,
        rubyLog,
        cleaning,
        ziipDone,
        today,
        fitnessSettings,
        fitnessOverrides,
        fitnessLogs,
        ziipSettings,
        skinPlan,
        ledMaskDone,
        todos,
        meals,
        weeklyPool,
        todayPicks,
        poolDone,
        recurringTasks,
        recurringDone,
        weeklyReflections,
        setWeeklyReflections,
        focusItems,
        focusDone,
        setTab,
        setViewDate
      }
    ), tab === "ruby" && /* @__PURE__ */ React.createElement(RubyTab, { rubyLearning, setRubyLearning, today, rubyLog, setRubyLog, rubyEquip, setRubyEquip, rubyWeights, setRubyWeights }), tab === "weight" && /* @__PURE__ */ React.createElement(WeightTab, { logs: weightLogs, setLogs: setWeightLogs, segmentalMuscleLogs, setSegmentalMuscleLogs, weightGoal, setWeightGoal }), tab === "fitness" && /* @__PURE__ */ React.createElement(
      FitnessTab,
      {
        yogaSettings,
        setYogaSettings,
        yogaDone,
        setYogaDone,
        settings: fitnessSettings,
        setSettings: setFitnessSettings,
        fitnessOverrides,
        setFitnessOverrides,
        fitnessChangeLog,
        setFitnessChangeLog,
        logs: fitnessLogs,
        setLogs: setFitnessLogs,
        ironLogs,
        setIronLogs,
        ironEquipment,
        setIronEquipment,
        ironSubstitutions,
        setIronSubstitutions,
        ironNotes,
        setIronNotes,
        today,
        isRetreatDay,
        regularSession,
        block,
        blockIdx,
        weekNum,
        dayInBlock
      }
    ), tab === "skin" && /* @__PURE__ */ React.createElement(
      SkinTab,
      {
        todos,
        today,
        isRetreatDay,
        ziipSettings,
        setZiipSettings,
        ziipToday,
        ziipDayIdx,
        ziipPlanName,
        ziipPlanLength,
        ziipDone,
        setZiipDone,
        amDone,
        setAmDone,
        pmDone,
        setPmDone,
        skinPlan,
        setSkinPlan,
        ledMaskDone,
        setLedMaskDone,
        skinPurchases,
        setSkinPurchases
      }
    ), tab === "meals" && /* @__PURE__ */ React.createElement(
      MealsTab,
      {
        today,
        meals,
        setMeals,
        recipes,
        setRecipes,
        shoppingList,
        setShoppingList,
        nutritionTargets,
        setNutritionTargets,
        weeklyPool
      }
    ), tab === "cleaning" && /* @__PURE__ */ React.createElement(CleaningTab, { today, cleaning }), tab === "todo" && /* @__PURE__ */ React.createElement(
      TodoTab,
      {
        poolNotes,
        setPoolNotes,
        todos,
        setTodos,
        weeklyPool,
        setWeeklyPool,
        todayPicks,
        setTodayPicks,
        poolDone,
        dismissedIds,
        setDismissedIds,
        recurringTasks,
        setRecurringTasks,
        recurringDone,
        focusItems,
        setFocusItems,
        focusDone,
        today
      }
    ), tab === "settings" && /* @__PURE__ */ React.createElement(
      SettingsTab,
      {
        holiday,
        setHoliday,
        saveError,
        savingCount,
        weightLogs,
        setWeightLogs,
        weeklyPool,
        setWeeklyPool,
        dismissedIds,
        todos,
        setTodos,
        icloudUrlInput,
        setIcloudUrlInput,
        icloudStatus,
        icloudError,
        icloudLastSync,
        saveIcloudUrl,
        syncIcloudCalendar,
        corsProxyUrlInput,
        setCorsProxyUrlInput,
        saveCorsProxyUrl,
        exportBackup,
        importBackup,
        importMessage,
        lastBackupAt,
        hiddenTabs,
        setHiddenTabs,
        setTab
      }
    )));
  }
  function TodayTab({ rubyLearning, setYogaSettings, yogaSettings, yogaDone, setYogaDone, rubyLog, setRubyLog, cleaning, today, viewDate, setViewDate, fitnessSettings, setFitnessSettings, fitnessOverrides, fitnessLogs, setFitnessLogs, ziipSettings, setZiipSettings, ziipDone, setZiipDone, skinPlan, ledMaskDone, setLedMaskDone, todos, setTodos, weeklyPool, todayPicks, setTodayPicks, poolDone, setPoolDone, dailyOrder, setDailyOrder, recurringTasks, recurringDone, setRecurringDone, focusItems, setFocusItems, focusDone, setFocusDone, focusMissed, setFocusMissed, recurringMissed, setRecurringMissed, apptAttended, setApptAttended, generalNotes, setGeneralNotes, skinDayStatus, setSkinDayStatus, setWeeklyPool, timeScheduleSettings, setTimeScheduleSettings, morningTemplate, setMorningTemplate, eveningTemplate, setEveningTemplate, timeSchedules, setTimeSchedules, setTab }) {
    const isRetreatDay = RETREAT_DATES.includes(viewDate);
    const retreat = isRetreatDay ? RETREAT[viewDate] : null;
    const { ziipDayIdx, ziipToday } = computeZiipForDate(viewDate, ziipSettings, ziipDone);
    const carriedOverZiip = carriedOverZiipTreatments(viewDate, ziipSettings, ziipDone);
    const toggleZiipToday = (name) => {
      const cur = ziipDone[viewDate] || {};
      setZiipDone({ ...ziipDone, [viewDate]: { ...cur, [name]: !cur[name] } });
    };
    const ziipPushes = ziipSettings && ziipSettings.pushes || [];
    const isZiipPushed = ziipPushes.includes(viewDate);
    const canPushZiip = viewDate >= ZIIP_ROTATION_START && viewDate < ZIIP_HOLD_START && viewDate <= today && !!ziipToday && !ziipToday.rest && !ZIIP_AWAY_DATES.includes(viewDate);
    const setZiipPushed = (want) => {
      const base = { ...ziipSettings };
      base.pushes = want ? [...ziipPushes.filter((q) => q !== viewDate), viewDate].sort() : ziipPushes.filter((q) => q !== viewDate);
      setZiipSettings(base);
    };
    const toggleZiipCarried = (fromDate, name) => {
      const cur = ziipDone[fromDate] || {};
      setZiipDone({ ...ziipDone, [fromDate]: { ...cur, [name]: !cur[name] } });
    };
    const { weekNum, block, regularSession, isOverridden, isPaused } = computeFitnessForDate(viewDate, fitnessSettings, fitnessOverrides);
    const activePause = isPaused ? fitnessPauseFor(viewDate, fitnessSettings) : null;
    const todayFitnessLog = (fitnessLogs || []).find((l) => l.date === viewDate);
    const fitnessStatus = todayFitnessLog ? todayFitnessLog.status : null;
    const pushedDates = fitnessSettings && fitnessSettings.pushes || [];
    const isPushedToday = pushedDates.includes(viewDate);
    const [pushPrompt, setPushPrompt] = useState(false);
    useEffect(() => {
      setPushPrompt(false);
    }, [viewDate]);
    const pushNextDate = !isRetreatDay && !isOverridden && fitnessTrackSlot(viewDate, fitnessSettings) ? nextFitnessSlotDate(viewDate, fitnessSettings) : null;
    const setPushed = (wantPushed) => {
      const has = pushedDates.includes(viewDate);
      if (wantPushed && !has) setFitnessSettings({ ...fitnessSettings, pushes: [...pushedDates, viewDate].sort() });
      else if (!wantPushed && has) setFitnessSettings({ ...fitnessSettings, pushes: pushedDates.filter((d) => d !== viewDate) });
    };
    const logFitnessStatus = (status) => {
      const others = (fitnessLogs || []).filter((l) => l.date !== viewDate);
      setFitnessLogs([...others, { date: viewDate, session: regularSession, note: "", status }].sort((a, b) => a.date.localeCompare(b.date)));
    };
    const setFitnessGlanceStatus = (status) => {
      const others = (fitnessLogs || []).filter((l) => l.date !== viewDate);
      setPushPrompt(false);
      if (fitnessStatus === status) {
        setFitnessLogs(others);
        setPushed(false);
      } else if (status === "missed" && pushNextDate) {
        setPushPrompt(true);
      } else {
        setFitnessLogs([...others, { date: viewDate, session: regularSession, note: "", status }].sort((a, b) => a.date.localeCompare(b.date)));
        if (status !== "missed") setPushed(false);
      }
    };
    const skinStatusToday = skinDayStatus[viewDate] || null;
    const setSkinStatus = (status) => {
      if (skinStatusToday === status) {
        const next = { ...skinDayStatus };
        delete next[viewDate];
        setSkinDayStatus(next);
      } else {
        setSkinDayStatus({ ...skinDayStatus, [viewDate]: status });
      }
    };
    const appts = (todos || []).filter((t) => t.date === viewDate && (t.source === "calendar" || t.source === "calendar-live" || t.source === "retreat")).sort((a, b) => apptSortKey(a.text).localeCompare(apptSortKey(b.text)));
    const otherTodos = (todos || []).filter((t) => t.date === viewDate && t.source !== "calendar" && t.source !== "calendar-live" && t.source !== "retreat");
    const dailyStats = dailyTaskStats(viewDate, todos, todayPicks, poolDone, recurringTasks, recurringDone);
    const taskStreak = computeTaskStreak(today, todos, todayPicks, poolDone, recurringTasks, recurringDone);
    const dow = dayOfWeekISO(viewDate);
    const schedule = skinPlan[dow];
    const isNonZiipDay = (!ziipToday || ziipToday.rest) && !(ziipToday && ziipToday.away);
    const ledMaskDoneToday = !!ledMaskDone[viewDate];
    const toggleLedMask = () => setLedMaskDone({ ...ledMaskDone, [viewDate]: !ledMaskDoneToday });
    const hasExfoliatingCleanseAm = schedule.am.some((s) => s.id === "active_cleanse");
    const isToday = viewDate === today;
    const pickedIds = todayPicks[viewDate] || [];
    const pickedItems = weeklyPool.filter((p) => pickedIds.includes(p.id));
    const doneIds = poolDone[viewDate] || [];
    const dueRecurring = dueRecurringTasksForDate(viewDate, recurringTasks, recurringDone);
    const recurringDoneIds = recurringDone[viewDate] || [];
    const [quickAddText, setQuickAddText] = useState("");
    const addQuickTask = () => {
      if (!quickAddText.trim()) return;
      setTodos([...todos || [], { id: "t-" + Date.now(), date: viewDate, text: quickAddText.trim(), source: "manual", done: false }]);
      setQuickAddText("");
    };
    const [newNoteText, setNewNoteText] = useState("");
    const addGeneralNote = () => {
      if (!newNoteText.trim()) return;
      setGeneralNotes([...generalNotes || [], { id: "note-" + Date.now(), text: newNoteText.trim(), done: false }]);
      setNewNoteText("");
    };
    const toggleGeneralNote = (id) => {
      setGeneralNotes((generalNotes || []).map((n) => n.id === id ? { ...n, done: !n.done } : n));
    };
    const removeGeneralNote = (id) => {
      setGeneralNotes((generalNotes || []).filter((n) => n.id !== id));
    };
    const [editingNoteId, setEditingNoteId] = useState(null);
    const [editNoteText, setEditNoteText] = useState("");
    const startEditNote = (n) => {
      setEditingNoteId(n.id);
      setEditNoteText(n.text);
    };
    const saveEditNote = (id) => {
      const trimmed = editNoteText.trim();
      if (trimmed) setGeneralNotes((generalNotes || []).map((n) => n.id === id ? { ...n, text: trimmed } : n));
      setEditingNoteId(null);
    };
    const togglePoolDoneToday = (id) => {
      const cur = poolDone[viewDate] || [];
      const next = cur.includes(id) ? cur.filter((i) => i !== id) : [...cur, id];
      setPoolDone({ ...poolDone, [viewDate]: next });
    };
    const toggleTodoDone = (id) => {
      setTodos((todos || []).map((t) => t.id === id ? { ...t, done: !t.done } : t));
    };
    const removeQuickTask = (id) => {
      setTodos((todos || []).filter((t) => t.id !== id));
    };
    const promoteToPool = (t) => {
      const steps = (t.steps || []).map((s) => ({ ...s, id: "pstep-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5) }));
      setWeeklyPool([...weeklyPool, { id: "pool-" + Date.now(), text: t.text, steps }]);
      removeQuickTask(t.id);
    };
    const [editingTodoId, setEditingTodoId] = useState(null);
    const [editTodoText, setEditTodoText] = useState("");
    const startEditTodo = (t) => {
      setEditingTodoId(t.id);
      setEditTodoText(t.text);
    };
    const saveEditTodo = (id) => {
      if (editTodoText.trim()) setTodos((todos || []).map((t) => t.id === id ? { ...t, text: editTodoText.trim() } : t));
      setEditingTodoId(null);
    };
    const unpickToday = (id) => {
      const cur = todayPicks[viewDate] || [];
      setTodayPicks({ ...todayPicks, [viewDate]: cur.filter((i) => i !== id) });
    };
    const toggleRecurringDone = (id) => {
      const cur = recurringDone[viewDate] || [];
      const next = cur.includes(id) ? cur.filter((i) => i !== id) : [...cur, id];
      setRecurringDone({ ...recurringDone, [viewDate]: next });
    };
    const [expandedSteps, setExpandedSteps] = useState({});
    const [newStepText, setNewStepText] = useState({});
    const toggleStepsExpanded = (todoId) => setExpandedSteps({ ...expandedSteps, [todoId]: !expandedSteps[todoId] });
    const addTodoStep = (todoId, text) => {
      if (!text.trim()) return;
      setTodos((todos || []).map((t) => t.id === todoId ? syncAutoDone({ ...t, steps: [...t.steps || [], { id: "step-" + Date.now(), text: text.trim(), done: false }] }) : t));
      setExpandedSteps({ ...expandedSteps, [todoId]: true });
    };
    const syncAutoDone = (t) => t.autoDone ? { ...t, done: (t.steps || []).length > 0 && (t.steps || []).every((x) => x.done) } : t;
    const toggleTodoStepDone = (todoId, stepId) => {
      setTodos((todos || []).map((t) => t.id === todoId ? syncAutoDone({ ...t, steps: (t.steps || []).map((s) => s.id === stepId ? { ...s, done: !s.done } : s) }) : t));
    };
    const [combineMode, setCombineMode] = useState(false);
    const [combineSel, setCombineSel] = useState({});
    const [combineName, setCombineName] = useState("");
    const cancelCombine = () => {
      setCombineMode(false);
      setCombineSel({});
      setCombineName("");
    };
    const doCombine = () => {
      const picked = orderedItems.filter((t) => t.kind === "todo" && combineSel[t.id]);
      if (picked.length < 2 || !combineName.trim()) return;
      const stamp = Date.now();
      let n = 0;
      const steps = [];
      picked.forEach((t) => {
        const sub = t.steps || [];
        if (sub.length === 0) steps.push({ id: "step-" + stamp + "-" + n++, text: t.text, done: !!t.done });
        else sub.forEach((x) => steps.push({ id: "step-" + stamp + "-" + n++, text: t.text + ": " + x.text, done: !!x.done }));
      });
      const parentId = "t-" + stamp;
      const parent = { id: parentId, date: viewDate, text: combineName.trim(), source: "manual", autoDone: true, steps, done: steps.every((x) => x.done) };
      const pickedIds2 = new Set(picked.map((t) => t.id));
      setTodos([...(todos || []).filter((t) => !pickedIds2.has(t.id)), parent]);
      const ids = orderedItems.map((t) => t.id);
      const firstIdx = ids.findIndex((id) => pickedIds2.has(id));
      const nextIds = [];
      ids.forEach((id, i) => {
        if (i === firstIdx) nextIds.push(parentId);
        else if (!pickedIds2.has(id)) nextIds.push(id);
      });
      setDailyOrder({ ...dailyOrder, [viewDate]: nextIds });
      setExpandedSteps({ ...expandedSteps, [parentId]: true });
      cancelCombine();
    };
    const removeTodoStep = (todoId, stepId) => {
      setTodos((todos || []).map((t) => t.id === todoId ? syncAutoDone({ ...t, steps: (t.steps || []).filter((s) => s.id !== stepId) }) : t));
    };
    const moveTodoStep = (todoId, stepId, direction) => {
      setTodos((todos || []).map((t) => {
        if (t.id !== todoId) return t;
        const steps = t.steps || [];
        const idx = steps.findIndex((s) => s.id === stepId);
        const swapIdx = idx + direction;
        if (idx === -1 || swapIdx < 0 || swapIdx >= steps.length) return t;
        const next = [...steps];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        return { ...t, steps: next };
      }));
    };
    const [editingStepId, setEditingStepId] = useState(null);
    const [editStepText, setEditStepText] = useState("");
    const startEditTodoStep = (s) => {
      setEditingStepId(s.id);
      setEditStepText(s.text);
    };
    const saveEditTodoStep = (todoId, stepId) => {
      if (editStepText.trim()) {
        setTodos((todos || []).map((t) => t.id === todoId ? { ...t, steps: (t.steps || []).map((s) => s.id === stepId ? { ...s, text: editStepText.trim() } : s) } : t));
      }
      setEditingStepId(null);
    };
    const [expandedFocusSteps, setExpandedFocusSteps] = useState({});
    const toggleFocusStepsExpanded = (focusId) => setExpandedFocusSteps({ ...expandedFocusSteps, [focusId]: !expandedFocusSteps[focusId] });
    const toggleFocusStepDone = (focusId, stepId) => {
      setFocusItems((focusItems || []).map((f) => f.id === focusId ? { ...f, steps: (f.steps || []).map((s) => s.id === stepId ? { ...s, done: !s.done } : s) } : f));
    };
    const naturalItems = [
      ...pickedItems.map((t) => ({ ...t, kind: "pool" })),
      ...otherTodos.map((t) => ({ ...t, kind: "todo" }))
    ];
    const savedOrder = dailyOrder[viewDate] || [];
    const isItemDone = (t) => t.kind === "pool" ? doneIds.includes(t.id) : !!t.done;
    const orderedItems = [...naturalItems].sort((a, b) => {
      const doneA = isItemDone(a);
      const doneB = isItemDone(b);
      if (doneA !== doneB) return doneA ? 1 : -1;
      const ia = savedOrder.indexOf(a.id);
      const ib = savedOrder.indexOf(b.id);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    const moveItem = (id, direction) => {
      const currentIds = orderedItems.map((it) => it.id);
      const idx = currentIds.indexOf(id);
      const swapWith = idx + direction;
      if (swapWith < 0 || swapWith >= currentIds.length) return;
      [currentIds[idx], currentIds[swapWith]] = [currentIds[swapWith], currentIds[idx]];
      setDailyOrder({ ...dailyOrder, [viewDate]: currentIds });
    };
    const shiftDay = (n) => {
      setViewDate(addDaysISO(viewDate, n));
    };
    return /* @__PURE__ */ React.createElement("div", null, holidayOn(viewDate) && /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.gold, background: COLORS.claySoft } }, /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, "On holiday"), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 13.5, color: COLORS.ink } }, "Fitness, ZIIP, skin care, cleaning and recurring tasks are paused until ", fmtDate(HOLIDAY.to), ". Nothing will be owed when you are back.")), /* @__PURE__ */ React.createElement(Card, { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => shiftDay(-1), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u2039"), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14.5, fontWeight: 700, color: COLORS.ink } }, isToday ? "Today" : fmtDate(viewDate)), !isToday && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft } }, fmtDate(viewDate)), !isToday && /* @__PURE__ */ React.createElement("button", { onClick: () => setViewDate(today), style: { background: "none", border: "none", color: COLORS.clay, fontSize: 11, cursor: "pointer", padding: 0 } }, "back to today")), /* @__PURE__ */ React.createElement("button", { onClick: () => shiftDay(1), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u203A")), focusItems.length > 0 && /* @__PURE__ */ React.createElement(Card, { style: { background: COLORS.claySoft, borderColor: COLORS.clay } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, fontWeight: 700, color: COLORS.clay, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 } }, "Focus"), focusItems.map((f) => {
      const doneIds2 = focusDone[viewDate] || [];
      const missedIds = focusMissed[viewDate] || [];
      const isDone = doneIds2.includes(f.id);
      const isMissed = missedIds.includes(f.id);
      const toggle = () => {
        const next = isDone ? doneIds2.filter((id) => id !== f.id) : [...doneIds2, f.id];
        setFocusDone({ ...focusDone, [viewDate]: next });
        if (!isDone && isMissed) setFocusMissed({ ...focusMissed, [viewDate]: missedIds.filter((id) => id !== f.id) });
      };
      const toggleMissed = () => {
        const next = isMissed ? missedIds.filter((id) => id !== f.id) : [...missedIds, f.id];
        setFocusMissed({ ...focusMissed, [viewDate]: next });
        if (!isMissed && isDone) setFocusDone({ ...focusDone, [viewDate]: doneIds2.filter((id) => id !== f.id) });
      };
      const streak = computeFocusStreak(today, f.id, focusDone);
      const steps = f.steps || [];
      const stepsExpanded = expandedFocusSteps[f.id];
      return /* @__PURE__ */ React.createElement("div", { key: f.id, style: { padding: "3px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: isDone, onChange: toggle, style: { accentColor: COLORS.clay, width: 16, height: 16 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, color: isMissed ? COLORS.danger : COLORS.ink, textDecoration: isDone ? "line-through" : "none", opacity: isDone ? 0.6 : 1 } }, f.text), streak > 1 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.clay, fontWeight: 700 } }, "\u{1F525} ", streak), /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: toggleMissed,
          title: isMissed ? "Marked not completed \u2014 tap to clear" : "Mark as not completed",
          style: { background: "none", border: "none", cursor: "pointer", color: isMissed ? COLORS.danger : COLORS.inkSoft, fontSize: isMissed ? 20 : 16, fontWeight: 900, padding: "0 2px", lineHeight: 1 }
        },
        "\u2715"
      )), steps.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginLeft: 24 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => toggleFocusStepsExpanded(f.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5, padding: "2px 0" } }, stepsExpanded ? "\u25BE" : "\u25B8", " steps (", steps.filter((s) => s.done).length, "/", steps.length, ")"), stepsExpanded && /* @__PURE__ */ React.createElement("div", { style: { paddingLeft: 4 } }, steps.map((s) => /* @__PURE__ */ React.createElement("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 6, padding: "2px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: s.done, onChange: () => toggleFocusStepDone(f.id, s.id), style: { accentColor: COLORS.clay, width: 14, height: 14, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, color: s.done ? COLORS.inkSoft : COLORS.ink, textDecoration: s.done ? "line-through" : "none" } }, s.text))))));
    })), /* @__PURE__ */ React.createElement(Card, { style: (() => {
      const attendedIds = apptAttended[viewDate] || [];
      const allAttended = appts.length > 0 && appts.every((t) => attendedIds.includes(t.id));
      return allAttended ? { borderColor: COLORS.green, background: "#A9D6A9" } : {};
    })() }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Appointments & events"), appts.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "Nothing on the calendar.") : appts.map((t) => {
      const attendedIds = apptAttended[viewDate] || [];
      const attended = attendedIds.includes(t.id);
      const toggleAttended = () => {
        const next = attended ? attendedIds.filter((id) => id !== t.id) : [...attendedIds, t.id];
        setApptAttended({ ...apptAttended, [viewDate]: next });
      };
      return /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 6px", borderRadius: 6, background: attended ? "#A9D6A9" : "transparent" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: attended, onChange: toggleAttended, style: { accentColor: COLORS.green, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, color: COLORS.ink, textDecoration: attended ? "line-through" : "none", opacity: attended ? 0.75 : 1 } }, t.text));
    })), /* @__PURE__ */ React.createElement(Card, { style: { borderColor: fitnessStatus === "done" ? COLORS.green : fitnessStatus === "missed" ? COLORS.danger : COLORS.gold, background: fitnessStatus === "done" ? "#A9D6A9" : fitnessStatus === "missed" ? "#F0A99E" : isRetreatDay ? COLORS.claySoft : COLORS.card } }, retreat ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, "RETREAT \u2014 ", retreat.theme), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 14, lineHeight: 1.6, color: COLORS.ink } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Yoga:"), " ", retreat.yoga), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Training:"), " ", retreat.training), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Treatment:"), " ", retreat.treatment), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontStyle: "italic", color: COLORS.clay } }, retreat.skinNote))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Pill, null, "Week ", weekNum, " \u2014 ", block.name), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 15, color: COLORS.ink } }, regularSession), /* @__PURE__ */ React.createElement(YogaTickLine, { date: viewDate, today, yogaSettings, yogaDone, setYogaDone }), /* @__PURE__ */ React.createElement(PlanPushButtons, { date: viewDate, today, fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings }), isOverridden && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 11.5, color: COLORS.clay } }, "Swapped from the regular schedule \u2014 change it back anytime in Fitness."), activePause && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 11.5, color: COLORS.clay } }, activePause.pending ? "Training is on a total pause \u2014 open the Fitness tab to choose how to restart." : activePause.long ? `Total pause from ${fmtDate(activePause.pause.from)} \u2014 you choose how to restart in the Fitness tab when you're back.` : `On holiday \u2014 sessions are skipped and the programme carries on as scheduled from ${fmtDate(addDaysISO(activePause.pause.to, 1))}.`), !activePause && holidayOn(viewDate) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 11.5, color: COLORS.clay } }, "On holiday: the programme holds its place and carries on from this point after the holiday."), fitnessStatus === "missed" && isPushedToday && pushNextDate && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 11.5, color: COLORS.clay } }, "Pushed to ", fmtDate(pushNextDate), " \u2014 the rest of the sequence moved along with it. Tap \u2715 again to undo."), pushPrompt && pushNextDate && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, padding: 8, borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.ink, marginBottom: 6 } }, "Move this session to ", fmtDate(pushNextDate), " and push the rest of the ", fitnessTrackSlot(viewDate, fitnessSettings).label, " sequence along by one session?"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Btn, { onClick: () => {
      logFitnessStatus("missed");
      setPushed(true);
      setPushPrompt(false);
    } }, "Push sequence along"), /* @__PURE__ */ React.createElement(Btn, { onClick: () => {
      logFitnessStatus("missed");
      setPushPrompt(false);
    } }, "Just skip it"), /* @__PURE__ */ React.createElement("button", { onClick: () => setPushPrompt(false), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")))), /* @__PURE__ */ React.createElement("div", { style: { display: isPaused ? "none" : "flex", gap: 4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setFitnessGlanceStatus("done"),
        title: fitnessStatus === "done" ? "Marked completed \u2014 tap to clear" : "Mark completed",
        style: { background: "none", border: "none", cursor: "pointer", color: fitnessStatus === "done" ? COLORS.green : COLORS.inkSoft, fontSize: fitnessStatus === "done" ? 22 : 18, fontWeight: 900, padding: "0 2px", lineHeight: 1 }
      },
      "\u2713"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setFitnessGlanceStatus("missed"),
        title: fitnessStatus === "missed" ? "Marked not completed \u2014 tap to clear" : "Mark not completed",
        style: { background: "none", border: "none", cursor: "pointer", color: fitnessStatus === "missed" ? COLORS.danger : COLORS.inkSoft, fontSize: fitnessStatus === "missed" ? 22 : 18, fontWeight: 900, padding: "0 2px", lineHeight: 1 }
      },
      "\u2715"
    ))))), holidayOn(viewDate) ? /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Skin"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, "Paused for your holiday.")) : /* @__PURE__ */ React.createElement(Card, { style: { borderColor: skinStatusToday === "done" ? COLORS.green : skinStatusToday === "missed" ? COLORS.danger : COLORS.line, background: skinStatusToday === "done" ? "#A9D6A9" : skinStatusToday === "missed" ? "#F0A99E" : COLORS.card } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Skin")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setSkinStatus("done"),
        title: skinStatusToday === "done" ? "Marked completed \u2014 tap to clear" : "Mark completed",
        style: { background: "none", border: "none", cursor: "pointer", color: skinStatusToday === "done" ? COLORS.green : COLORS.inkSoft, fontSize: skinStatusToday === "done" ? 22 : 18, fontWeight: 900, padding: "0 2px", lineHeight: 1 }
      },
      "\u2713"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        onClick: () => setSkinStatus("missed"),
        title: skinStatusToday === "missed" ? "Marked not completed \u2014 tap to clear" : "Mark not completed",
        style: { background: "none", border: "none", cursor: "pointer", color: skinStatusToday === "missed" ? COLORS.danger : COLORS.inkSoft, fontSize: skinStatusToday === "missed" ? 22 : 18, fontWeight: 900, padding: "0 2px", lineHeight: 1 }
      },
      "\u2715"
    ))), ziipToday && !ziipToday.rest ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 2 } }, "ZIIP Day ", ziipDayIdx + 1), ziipToday.t.map(([n, m]) => /* @__PURE__ */ React.createElement("div", { key: n, style: { display: "flex", alignItems: "center", gap: 8, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!(ziipDone[viewDate] || {})[n], onChange: () => toggleZiipToday(n), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink } }, n, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontSize: 12.5 } }, "(", m, " min)")))), isZiipPushed && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 12, color: COLORS.clay } }, "Pushed along: this day's treatments move to ", fmtDate(addDaysISO(viewDate, 1)), " and the rest of the rotation shifts by one.", " ", /* @__PURE__ */ React.createElement("button", { onClick: () => setZiipPushed(false), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12, padding: 0 } }, "undo")), viewDate >= ZIIP_HOLD_START && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 11.5, color: COLORS.inkSoft } }, "Missed days repeat on their own: the rotation moves on once every treatment for the day is ticked."), !isZiipPushed && canPushZiip && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setZiipPushed(true), style: { background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 12.5, fontWeight: 600, padding: 0 } }, "Missed it? Push the rotation along"))) : ziipToday === null ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, "ZIIP: outside the current 30-day plan.") : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, ziipToday.paused ? "ZIIP: paused (the rotation carries on when you resume it on the Skin tab)" : ziipToday.away ? "ZIIP: away, skipped (the rotation carries on when you are back)" : "ZIIP: rest day"), carriedOverZiip.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingTop: 8, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.clay, fontWeight: 700, marginBottom: 2 } }, "Still owed from earlier"), carriedOverZiip.map((c) => /* @__PURE__ */ React.createElement("div", { key: c.fromDate + "|" + c.name, style: { display: "flex", alignItems: "center", gap: 8, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: false, onChange: () => toggleZiipCarried(c.fromDate, c.name), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink } }, c.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontSize: 12.5 } }, "(", c.mins, " min)"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.clay, marginLeft: 6 } }, "rolled over from ", fmtDate(c.fromDate)))))), skinExtrasForDate(viewDate, isRetreatDay, hasApptOn(todos, viewDate), ziipSettings).map((x) => /* @__PURE__ */ React.createElement("div", { key: x.name, style: { marginTop: 8, paddingTop: 8, borderTop: `1px solid ${COLORS.line}`, display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!(ziipDone[viewDate] || {})[x.name], onChange: () => toggleZiipToday(x.name), style: { accentColor: COLORS.clay, width: 16, height: 16 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, color: COLORS.ink } }, x.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontSize: 12.5 } }, "(", x.note, ")")))), isNonZiipDay && !isRetreatDay && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingTop: 8, borderTop: `1px solid ${COLORS.line}`, display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: ledMaskDoneToday, onChange: toggleLedMask, style: { accentColor: COLORS.clay, width: 16, height: 16 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, color: COLORS.ink } }, "LED mask")), !isRetreatDay && (hasExfoliatingCleanseAm || dow === 4) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingTop: 8, borderTop: `1px solid ${COLORS.line}` } }, dow === 4 && /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, isDermaplaneNight(viewDate) ? "Dermaplaning night" : "Exfoliation night"), hasExfoliatingCleanseAm && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, marginTop: 4 } }, "AM: Exfoliating cleanse day"), dow === 4 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, marginTop: 4 } }, isDermaplaneNight(viewDate) ? "PM: Dermaplaning night (replaces exfoliation)" : "PM: Exfoliation night")), isToday && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setTab("skin"), style: { background: "none", border: "none", color: COLORS.green, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Open full skin checklist \u2192"))), /* @__PURE__ */ React.createElement(RubyGlanceCard, { rubyLearning, viewDate, today, rubyLog, setRubyLog, setTab }), dueRecurring.length > 0 && /* @__PURE__ */ React.createElement(Card, { style: dueRecurring.every((t) => recurringDoneIds.includes(t.id)) ? { borderColor: COLORS.green, background: "#A9D6A9" } : {} }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Recurring tasks"), dueRecurring.map((t) => {
      const done = recurringDoneIds.includes(t.id);
      const missedIds = recurringMissed[viewDate] || [];
      const missed = missedIds.includes(t.id);
      const toggleRecurringMissed = () => {
        const next = missed ? missedIds.filter((id) => id !== t.id) : [...missedIds, t.id];
        setRecurringMissed({ ...recurringMissed, [viewDate]: next });
        if (!missed && done) toggleRecurringDone(t.id);
      };
      const toggleDoneWithClear = () => {
        toggleRecurringDone(t.id);
        if (!done && missed) setRecurringMissed({ ...recurringMissed, [viewDate]: missedIds.filter((id) => id !== t.id) });
      };
      return /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 6px", borderRadius: 6, background: done ? "#A9D6A9" : missed ? "#F0A99E" : "transparent" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: done, onChange: toggleDoneWithClear, style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: missed ? COLORS.danger : done ? COLORS.inkSoft : COLORS.ink, textDecoration: done ? "line-through" : "none" } }, t.text, !done && recurringRolledFrom(t, viewDate) && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.clay, marginLeft: 6 } }, "rolled over from ", fmtDate(recurringRolledFrom(t, viewDate)))), /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: toggleRecurringMissed,
          title: missed ? "Marked not completed \u2014 tap to clear" : "Mark as not completed",
          style: { background: "none", border: "none", cursor: "pointer", color: missed ? COLORS.danger : COLORS.inkSoft, fontSize: missed ? 20 : 16, fontWeight: 900, padding: "0 2px", lineHeight: 1, flexShrink: 0 }
        },
        "\u2715"
      ));
    })), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, isToday ? "Today's to-do list" : `To-do \u2014 ${fmtDate(viewDate)}`), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink, marginBottom: 10, paddingBottom: 8, borderBottom: `1px solid ${COLORS.line}` } }, dailyStats.total > 0 ? `${dailyStats.done} of ${dailyStats.total} tasks done` : "No tasks tracked today", taskStreak > 1 && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: 8, color: COLORS.clay, fontWeight: 600 } }, "\u{1F525} ", taskStreak, "-day streak")), orderedItems.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 8 } }, "Nothing on the list for this day yet.") : /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, orderedItems.map((t, i) => {
      const done = t.kind === "pool" ? doneIds.includes(t.id) : !!t.done;
      const toggle = t.kind === "pool" ? () => togglePoolDoneToday(t.id) : () => toggleTodoDone(t.id);
      const removeAction = t.kind === "pool" ? () => unpickToday(t.id) : () => removeQuickTask(t.id);
      const removeLabel = t.kind === "pool" ? "remove" : "\u2715";
      const removeColor = t.kind === "pool" ? COLORS.inkSoft : COLORS.danger;
      const editing = t.kind === "todo" && editingTodoId === t.id;
      const stepsExpanded = expandedSteps[t.id];
      const steps = t.steps || [];
      return /* @__PURE__ */ React.createElement("div", { key: t.id, style: { padding: "5px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: editing ? "flex-start" : "center", gap: 6, flexWrap: editing ? "wrap" : "nowrap" } }, combineMode && (t.kind === "todo" ? /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!combineSel[t.id], onChange: () => setCombineSel({ ...combineSel, [t.id]: !combineSel[t.id] }), title: "Select to combine", style: { accentColor: COLORS.green, width: 18, height: 18, flexShrink: 0 } }) : /* @__PURE__ */ React.createElement("span", { style: { width: 18, flexShrink: 0 } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveItem(t.id, -1), disabled: i === 0, style: { background: "none", border: "none", color: i === 0 ? COLORS.line : COLORS.inkSoft, cursor: i === 0 ? "default" : "pointer", fontSize: 12, lineHeight: 1, padding: "1px 4px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveItem(t.id, 1), disabled: i === orderedItems.length - 1, style: { background: "none", border: "none", color: i === orderedItems.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: i === orderedItems.length - 1 ? "default" : "pointer", fontSize: 12, lineHeight: 1, padding: "1px 4px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: done, onChange: toggle, style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0, marginTop: editing ? 6 : 0 } }), editing ? /* @__PURE__ */ React.createElement(
        "textarea",
        {
          value: editTodoText,
          onChange: (e) => setEditTodoText(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              saveEditTodo(t.id);
            }
            if (e.key === "Escape") setEditingTodoId(null);
          },
          autoFocus: true,
          rows: 2,
          style: { flex: "1 1 100%", fontSize: 14, fontFamily: "inherit", padding: "6px 8px", borderRadius: 6, border: `1px solid ${COLORS.line}`, resize: "vertical", boxSizing: "border-box" }
        }
      ) : /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: done ? COLORS.inkSoft : COLORS.ink, textDecoration: done ? "line-through" : "none" } }, t.text), t.kind === "todo" && (editing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditTodo(t.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingTodoId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => promoteToPool(t), title: "Move to the weekly task pool", style: { background: "none", border: "none", color: COLORS.slate, cursor: "pointer", fontSize: 11.5 } }, "\u2192 Pool"), /* @__PURE__ */ React.createElement("button", { onClick: () => startEditTodo(t), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, "edit"))), removeAction && !editing && /* @__PURE__ */ React.createElement("button", { onClick: removeAction, title: t.kind === "pool" ? "Remove from today's list (stays in the pool)" : void 0, style: { background: "none", border: "none", color: removeColor, cursor: "pointer", fontSize: t.kind === "pool" ? 11 : 12 } }, removeLabel)), t.kind === "todo" && !editing && /* @__PURE__ */ React.createElement("div", { style: { marginLeft: 40 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => toggleStepsExpanded(t.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5, padding: "2px 0" } }, steps.length > 0 ? `${stepsExpanded ? "\u25BE" : "\u25B8"} steps (${steps.filter((s) => s.done).length}/${steps.length})` : `${stepsExpanded ? "\u25BE" : "\u25B8"} add steps`), stepsExpanded && /* @__PURE__ */ React.createElement("div", { style: { paddingLeft: 4 } }, steps.map((s, si) => {
        const stepEditing = editingStepId === s.id;
        return /* @__PURE__ */ React.createElement("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 6, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveTodoStep(t.id, s.id, -1), disabled: si === 0, style: { background: "none", border: "none", color: si === 0 ? COLORS.line : COLORS.inkSoft, cursor: si === 0 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveTodoStep(t.id, s.id, 1), disabled: si === steps.length - 1, style: { background: "none", border: "none", color: si === steps.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: si === steps.length - 1 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: s.done, onChange: () => toggleTodoStepDone(t.id, s.id), style: { accentColor: COLORS.clay, width: 14, height: 14, flexShrink: 0 } }), stepEditing ? /* @__PURE__ */ React.createElement(
          Input,
          {
            value: editStepText,
            onChange: (e) => setEditStepText(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") saveEditTodoStep(t.id, s.id);
              if (e.key === "Escape") setEditingStepId(null);
            },
            autoFocus: true,
            style: { flex: 1, fontSize: 12.5 }
          }
        ) : /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, color: s.done ? COLORS.inkSoft : COLORS.ink, textDecoration: s.done ? "line-through" : "none" } }, s.text), stepEditing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditTodoStep(t.id, s.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingStepId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 11 } }, "cancel")) : /* @__PURE__ */ React.createElement("button", { onClick: () => startEditTodoStep(s), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeTodoStep(t.id, s.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 11 } }, "\u2715"));
      }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 4 } }, /* @__PURE__ */ React.createElement(
        Input,
        {
          placeholder: "Add a step",
          value: newStepText[t.id] || "",
          onChange: (e) => setNewStepText({ ...newStepText, [t.id]: e.target.value }),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              addTodoStep(t.id, newStepText[t.id] || "");
              setNewStepText({ ...newStepText, [t.id]: "" });
            }
          },
          style: { flex: 1, fontSize: 12.5 }
        }
      ), /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: () => {
            addTodoStep(t.id, newStepText[t.id] || "");
            setNewStepText({ ...newStepText, [t.id]: "" });
          },
          style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 600 }
        },
        "add"
      )))));
    })), combineMode ? /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${COLORS.green}`, borderRadius: 10, padding: 10, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 600, color: COLORS.ink, marginBottom: 4 } }, "Tick the tasks to combine, then name the new task"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 6 } }, "Each ticked task becomes a step. The originals are replaced, so there's nothing to delete or retype. Tasks that already have steps bring their steps with them."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "Name, e.g. Sewing", value: combineName, onChange: (e) => setCombineName(e.target.value), style: { flex: 1, minWidth: 140 } }), /* @__PURE__ */ React.createElement(Btn, { disabled: Object.values(combineSel).filter(Boolean).length < 2 || !combineName.trim(), onClick: doCombine }, "Combine ", Object.values(combineSel).filter(Boolean).length || ""), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: cancelCombine }, "Cancel"))) : orderedItems.filter((t) => t.kind === "todo").length >= 2 && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setCombineMode(true), style: { background: "none", border: "none", color: COLORS.green, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Combine tasks into one\u2026")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: isToday ? "Add a task for today\u2026" : `Add a task for ${fmtDate(viewDate)}\u2026`,
        value: quickAddText,
        onChange: (e) => setQuickAddText(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") addQuickTask();
        },
        style: { flex: 1 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { onClick: addQuickTask }, "Add")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setTab("todo"), style: { background: "none", border: "none", color: COLORS.green, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Pick more from the weekly pool \u2192"))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Notes & reminders"), (generalNotes || []).length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 8 } }, `Nothing here yet \u2014 for things you can't put on a specific day, like "when the interfacing arrives, use it for hemming t-shirts."`) : /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, generalNotes.map((n) => {
      const editing = editingNoteId === n.id;
      return /* @__PURE__ */ React.createElement("div", { key: n.id, style: { padding: "5px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: editing ? "flex-start" : "center", gap: 6, flexWrap: editing ? "wrap" : "nowrap" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: n.done, onChange: () => toggleGeneralNote(n.id), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0, marginTop: editing ? 6 : 0 } }), editing ? /* @__PURE__ */ React.createElement(
        "textarea",
        {
          value: editNoteText,
          onChange: (e) => setEditNoteText(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              saveEditNote(n.id);
            }
            if (e.key === "Escape") setEditingNoteId(null);
          },
          autoFocus: true,
          rows: 2,
          style: { flex: "1 1 100%", fontSize: 14, fontFamily: "inherit", padding: "6px 8px", borderRadius: 6, border: `1px solid ${COLORS.line}`, resize: "vertical", boxSizing: "border-box" }
        }
      ) : /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: n.done ? COLORS.inkSoft : COLORS.ink, textDecoration: n.done ? "line-through" : "none" } }, n.text), editing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditNote(n.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingNoteId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => startEditNote(n), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeGeneralNote(n.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))));
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        value: newNoteText,
        onChange: (e) => setNewNoteText(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") addGeneralNote();
        },
        placeholder: "Add a note or reminder...",
        style: { flex: 1 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { onClick: addGeneralNote }, "Add"))), /* @__PURE__ */ React.createElement(CollapsibleSchedule, null, /* @__PURE__ */ React.createElement(
      ScheduleSection,
      {
        viewDate,
        timeScheduleSettings,
        setTimeScheduleSettings,
        morningTemplate,
        setMorningTemplate,
        eveningTemplate,
        setEveningTemplate,
        timeSchedules,
        setTimeSchedules,
        todos,
        weeklyPool,
        recurringTasks,
        recurringDone
      }
    )));
  }
  var CLEANING_DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var CLEANING_MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var CLEANING_MONTH_PRESETS = [
    ["Every month", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
    ["Odd months", [1, 3, 5, 7, 9, 11]],
    ["Even months", [2, 4, 6, 8, 10, 12]],
    ["Quarterly (Jan)", [1, 4, 7, 10]],
    ["Quarterly (Feb)", [2, 5, 8, 11]],
    ["Quarterly (Mar)", [3, 6, 9, 12]]
  ];
  var CLEANING_NTH_RANGES = [["1-7", "1st (days 1 to 7)"], ["8-14", "2nd (days 8 to 14)"], ["15-21", "3rd (days 15 to 21)"], ["22-28", "4th (days 22 to 28)"], ["25-31", "Last (days 25 to 31)"], ["custom", "Custom range"]];
  function cleaningMonthsText(months) {
    if (!months || months.length === 12) return "every month";
    return months.map((m) => CLEANING_MONTH_NAMES[m - 1]).join(", ");
  }
  function cleaningOrdinal(n) {
    const s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function cleaningRuleSummary(rule) {
    if (!rule) return "";
    switch (rule.type) {
      case "daily":
        return "Every day";
      case "weekday":
        return "Every " + rule.dow.map((d) => CLEANING_DOW_NAMES[d]).join(" and ");
      case "fortnight":
        return `Every second ${CLEANING_DOW_NAMES[rule.dow]} (Week ${rule.week})`;
      case "interval":
        return `Every ${rule.days % 7 === 0 ? rule.days / 7 + (rule.days === 7 ? " week" : " weeks") : rule.days + " days"} from ${fmtDate(rule.anchor)}`;
      case "nth":
        return `${CLEANING_DOW_NAMES[rule.dow]} falling on days ${rule.from} to ${rule.to}, ${cleaningMonthsText(rule.months)}`;
      case "monthday":
        return `On the ${cleaningOrdinal(rule.day)}, ${cleaningMonthsText(rule.months)}`;
      case "imonths":
        return `Every ${rule.every === 1 ? "month" : rule.every + " months"}, on the ${cleaningOrdinal(Number(rule.anchor.slice(8, 10)))}, from ${fmtDate(rule.anchor)}`;
      case "once":
        return "Once, on " + fmtDate(rule.date);
      case "grout":
        return "Grout weekend (" + (rule.day === 1 ? "Saturday" : "Sunday") + ")";
      default:
        return "";
    }
  }
  function cleaningDraftFromTask(task, today) {
    const cur = cleaningRuleAt(task, today) || task.rules[task.rules.length - 1];
    const r = cur.rule;
    const d = { text: task.text, area: task.area, roll: task.roll === true ? "yes" : task.roll === false ? "no" : "default", freq: "weekdays", dows: [1], fdow: 5, week: "A", n: 2, nm: 3, anchor: today, nthDow: 6, nthRange: "1-7", nthFrom: 1, nthTo: 7, months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], day: 1, onceDate: today, locked: false, hasAlt: !!cur.ruleAlt };
    if (r.type === "daily") d.freq = "daily";
    else if (r.type === "weekday") {
      d.freq = "weekdays";
      d.dows = r.dow.slice();
    } else if (r.type === "fortnight") {
      d.freq = "fortnight";
      d.fdow = r.dow;
      d.week = r.week;
    } else if (r.type === "interval") {
      d.freq = "interval";
      d.n = Math.max(1, Math.round(r.days / 7));
      d.anchor = r.anchor;
    } else if (r.type === "imonths") {
      d.freq = "imonths";
      d.nm = r.every;
      d.anchor = r.anchor;
    } else if (r.type === "nth") {
      d.freq = "nth";
      d.nthDow = r.dow;
      d.nthFrom = r.from;
      d.nthTo = r.to;
      const key = r.from + "-" + r.to;
      d.nthRange = CLEANING_NTH_RANGES.some(([k]) => k === key) ? key : "custom";
      if (r.months) d.months = r.months.slice();
      if (r.offset) d.locked = true;
    } else if (r.type === "monthday") {
      d.freq = "monthday";
      d.day = r.day;
      if (r.months) d.months = r.months.slice();
    } else if (r.type === "once") {
      d.freq = "once";
      d.onceDate = r.date;
    } else if (r.type === "grout") d.locked = true;
    return d;
  }
  function cleaningRuleFromDraft(d) {
    if (d.freq === "daily") return { type: "daily" };
    if (d.freq === "weekdays") return d.dows.length ? { type: "weekday", dow: d.dows.slice().sort((a, b) => a - b) } : null;
    if (d.freq === "fortnight") return { type: "fortnight", dow: d.fdow, week: d.week };
    if (d.freq === "interval") return Number(d.n) >= 1 && d.anchor ? { type: "interval", days: Math.floor(Number(d.n)) * 7, anchor: d.anchor } : null;
    if (d.freq === "imonths") return Number(d.nm) >= 1 && d.anchor ? { type: "imonths", every: Math.floor(Number(d.nm)), anchor: d.anchor } : null;
    if (d.freq === "nth") {
      let from = d.nthFrom, to = d.nthTo;
      if (d.nthRange !== "custom") {
        const [a, b] = d.nthRange.split("-").map(Number);
        from = a;
        to = b;
      }
      if (!(from >= 1 && to <= 31 && from <= to) || !d.months.length) return null;
      return { type: "nth", dow: d.nthDow, from, to, months: d.months.length === 12 ? void 0 : d.months.slice().sort((a, b) => a - b) };
    }
    if (d.freq === "monthday") {
      if (!(d.day >= 1 && d.day <= 31) || !d.months.length) return null;
      return { type: "monthday", day: d.day, months: d.months.length === 12 ? void 0 : d.months.slice().sort((a, b) => a - b) };
    }
    if (d.freq === "once") return d.onceDate ? { type: "once", date: d.onceDate } : null;
    return null;
  }
  var CLEANING_WEEK_A_MONDAY = "2026-10-19";
  function cleaningMonthIndex(iso) {
    const [y, m] = iso.split("-").map(Number);
    return y * 12 + (m - 1);
  }
  function cleaningMonthStart(mi) {
    return `${Math.floor(mi / 12)}-${String(mi % 12 + 1).padStart(2, "0")}-01`;
  }
  function cleaningListInfo(task, today) {
    const cur = cleaningRuleAt(task, today) || task.rules[task.rules.length - 1];
    const r = cur && cur.rule;
    if (!r || r.type === "daily") return null;
    if (r.type === "weekday") return { unit: "weeks", n: 1, anchor: CLEANING_WEEK_A_MONDAY };
    if (r.type === "fortnight") return { unit: "weeks", n: 2, anchor: r.week === "A" ? CLEANING_WEEK_A_MONDAY : addDaysISO(CLEANING_WEEK_A_MONDAY, 7) };
    if (r.type === "interval") return { unit: "weeks", n: Math.max(1, Math.round(r.days / 7)), anchor: mondayOfWeekISO(r.anchor) };
    if (r.type === "imonths") return { unit: "months", n: r.every, anchor: cleaningMonthIndex(r.anchor) };
    if (r.type === "grout") return { unit: "months", n: 3, anchor: cleaningMonthIndex("2026-02-01") };
    if (r.type === "once") return { unit: "once", date: r.date };
    if (r.type === "nth" || r.type === "monthday") {
      const ms = (r.months || [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice().sort((a, b) => a - b);
      const n = ms.length > 0 && 12 % ms.length === 0 ? 12 / ms.length : 1;
      const even = n === 1 || ms.every((m, i) => i === 0 || m - ms[i - 1] === n);
      if (even && n > 1) return { unit: "months", n, anchor: cleaningMonthIndex("2026-" + String(ms[0]).padStart(2, "0") + "-01") };
      return { unit: "months", n: 1, anchor: cleaningMonthIndex("2026-01-01") };
    }
    return null;
  }
  function cleaningPeriod(info, d) {
    if (info.unit === "once") return { start: "0000-01-01", end: "9999-12-31" };
    if (info.unit === "weeks") {
      const k2 = Math.floor(daysBetween(info.anchor, d) / (7 * info.n));
      const start = addDaysISO(info.anchor, 7 * info.n * k2);
      return { start, end: addDaysISO(start, 7 * info.n - 1) };
    }
    const k = Math.floor((cleaningMonthIndex(d) - info.anchor) / info.n);
    const s0 = info.anchor + info.n * k;
    return { start: cleaningMonthStart(s0), end: addDaysISO(cleaningMonthStart(s0 + info.n), -1) };
  }
  function cleaningListLabel(info) {
    if (info.unit === "once") return "One-off";
    if (info.unit === "weeks") return info.n === 1 ? "Weekly" : info.n === 2 ? "Fortnightly" : `Every ${info.n} weeks`;
    return info.n === 1 ? "Monthly" : info.n === 3 ? "Quarterly" : info.n === 12 ? "Yearly" : `Every ${info.n} months`;
  }
  function cleaningListSort(info) {
    return info.unit === "once" ? 99999 : info.unit === "weeks" ? info.n * 7 : info.n * 30.4;
  }
  function cleaningCompletions(id, ticks, oldDone) {
    const out = ((ticks || {})[id] || []).slice();
    Object.entries(oldDone || {}).forEach(([k, v]) => {
      if (k.startsWith(id + "@") && typeof v === "string") out.push(v);
    });
    return out.sort();
  }
  function cleaningLists(tasks, today, ticks, oldDone) {
    const groups = {};
    tasks.forEach((t) => {
      if (t.hiddenFrom) return;
      const info = cleaningListInfo(t, today);
      if (!info) return;
      if (info.unit === "once" && info.date > today) return;
      const per = cleaningPeriod(info, today);
      const dates = cleaningCompletions(t.id, ticks, oldDone);
      const inPer = dates.filter((d) => d >= per.start && d <= per.end);
      const label = cleaningListLabel(info);
      const g = groups[label] || (groups[label] = { label, sort: cleaningListSort(info), unit: info.unit, items: [] });
      g.items.push({ task: t, done: inPer.length > 0, doneOn: inPer.length ? inPer[inPer.length - 1] : null, last: dates.length ? dates[dates.length - 1] : null, per });
    });
    return Object.values(groups).sort((a, b) => a.sort - b.sort);
  }
  function CleaningJobForm({ draft, setDraft, areas }) {
    const set = (patch) => setDraft({ ...draft, ...patch });
    const toggleIn = (arr, v) => arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
    const label = { fontSize: 12, fontWeight: 600, color: COLORS.slate, marginTop: 8, marginBottom: 3 };
    const chip = (on) => ({ border: `1px solid ${on ? COLORS.green : COLORS.line}`, background: on ? COLORS.green : "#fff", color: on ? "#fff" : COLORS.ink, borderRadius: 14, padding: "3px 9px", fontSize: 12.5, cursor: "pointer" });
    const monthPicker = /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: label }, "Months"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4 } }, CLEANING_MONTH_NAMES.map((m, i) => /* @__PURE__ */ React.createElement("button", { key: m, onClick: () => set({ months: toggleIn(draft.months, i + 1) }), style: chip(draft.months.includes(i + 1)) }, m))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 4, marginTop: 4 } }, CLEANING_MONTH_PRESETS.map(([n, ms]) => /* @__PURE__ */ React.createElement("button", { key: n, onClick: () => set({ months: ms }), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, n))));
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: label }, "What needs doing"), /* @__PURE__ */ React.createElement(Input, { value: draft.text, onChange: (e) => set({ text: e.target.value }), style: { width: "100%", boxSizing: "border-box" } }), /* @__PURE__ */ React.createElement("div", { style: label }, "Area"), /* @__PURE__ */ React.createElement(Input, { list: "cleaning-areas", value: draft.area, onChange: (e) => set({ area: e.target.value }), style: { width: "100%", boxSizing: "border-box" } }), /* @__PURE__ */ React.createElement("datalist", { id: "cleaning-areas" }, areas.map((a) => /* @__PURE__ */ React.createElement("option", { key: a, value: a }))), draft.locked ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginTop: 8 } }, "This job's timing is built around the grout weekend or a set offset, so you can change its name and area, hide it, or move single occurrences, but not its frequency.") : /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: label }, "How often"), /* @__PURE__ */ React.createElement(Select, { value: draft.freq, onChange: (e) => set({ freq: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "daily" }, "Every day"), /* @__PURE__ */ React.createElement("option", { value: "weekdays" }, "Weekly, on chosen days"), /* @__PURE__ */ React.createElement("option", { value: "fortnight" }, "Every second week (A or B weeks)"), /* @__PURE__ */ React.createElement("option", { value: "interval" }, "Every N weeks from a date"), /* @__PURE__ */ React.createElement("option", { value: "imonths" }, "Every N months from a date"), /* @__PURE__ */ React.createElement("option", { value: "nth" }, "Monthly-type, on a weekday within a date range"), /* @__PURE__ */ React.createElement("option", { value: "monthday" }, "Monthly-type, on a date of the month"), /* @__PURE__ */ React.createElement("option", { value: "once" }, "Once, on a date")), draft.freq === "weekdays" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, marginTop: 6, flexWrap: "wrap" } }, [1, 2, 3, 4, 5, 6, 0].map((dw) => /* @__PURE__ */ React.createElement("button", { key: dw, onClick: () => set({ dows: toggleIn(draft.dows, dw) }), style: chip(draft.dows.includes(dw)) }, CLEANING_DOW_NAMES[dw]))), draft.freq === "fortnight" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Select, { value: draft.fdow, onChange: (e) => set({ fdow: Number(e.target.value) }) }, [1, 2, 3, 4, 5, 6, 0].map((dw) => /* @__PURE__ */ React.createElement("option", { key: dw, value: dw }, CLEANING_DOW_NAMES[dw]))), /* @__PURE__ */ React.createElement(Select, { value: draft.week, onChange: (e) => set({ week: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "A" }, "Week A (23 Oct, 6 Nov, 20 Nov\u2026)"), /* @__PURE__ */ React.createElement("option", { value: "B" }, "Week B (30 Oct, 13 Nov, 27 Nov\u2026)"))), draft.freq === "interval" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "Every"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", value: draft.n, onChange: (e) => set({ n: e.target.value === "" ? "" : Math.max(1, Math.floor(Number(e.target.value)) || 1) }), style: { width: 70 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "weeks, starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: draft.anchor, onChange: (e) => set({ anchor: e.target.value }) })), draft.freq === "imonths" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "Every"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", value: draft.nm, onChange: (e) => set({ nm: e.target.value === "" ? "" : Math.max(1, Math.floor(Number(e.target.value)) || 1) }), style: { width: 70 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "months, starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: draft.anchor, onChange: (e) => set({ anchor: e.target.value }) })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 4 } }, "It repeats on the same day of the month as the start date. On a 31st, shorter months use their last day.")), draft.freq === "nth" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement(Select, { value: draft.nthDow, onChange: (e) => set({ nthDow: Number(e.target.value) }) }, [1, 2, 3, 4, 5, 6, 0].map((dw) => /* @__PURE__ */ React.createElement("option", { key: dw, value: dw }, CLEANING_DOW_NAMES[dw]))), /* @__PURE__ */ React.createElement(Select, { value: draft.nthRange, onChange: (e) => set({ nthRange: e.target.value }) }, CLEANING_NTH_RANGES.map(([k, t]) => /* @__PURE__ */ React.createElement("option", { key: k, value: k }, t)))), draft.nthRange === "custom" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "falling on days"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", max: "31", value: draft.nthFrom, onChange: (e) => set({ nthFrom: Number(e.target.value) }), style: { width: 60 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "to"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", max: "31", value: draft.nthTo, onChange: (e) => set({ nthTo: Number(e.target.value) }), style: { width: 60 } })), monthPicker), draft.freq === "monthday" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "On day"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", max: "31", value: draft.day, onChange: (e) => set({ day: Number(e.target.value) }), style: { width: 60 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "of the month (short months use their last day)")), monthPicker), draft.freq === "once" && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: draft.onceDate, onChange: (e) => set({ onceDate: e.target.value }) })), draft.hasAlt && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.clay, marginTop: 6 } }, "This job moves into the week in grout months. If you change its frequency that special handling is replaced by your new setting.")), /* @__PURE__ */ React.createElement("div", { style: label }, "If it's missed"), /* @__PURE__ */ React.createElement(Select, { value: draft.roll, onChange: (e) => set({ roll: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "default" }, "Standard (rolls over day after day until ticked)"), /* @__PURE__ */ React.createElement("option", { value: "yes" }, "Roll over until ticked"), /* @__PURE__ */ React.createElement("option", { value: "no" }, "Only show on its own day")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 6 } }, "Frequency changes apply from today. Earlier days and ticks stay as they were."));
  }
  function CleaningManage({ today, cleaning }) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [draft, setDraft] = useState(null);
    const jobs = cleaning.jobsCfg;
    const tasks = cleaning.allTasks;
    const areas = [...new Set(tasks.map((t) => t.area))].sort();
    const startNew = () => {
      setEditing("new");
      setDraft({ ...cleaningDraftFromTask({ text: "", area: "", rules: [{ from: today, rule: { type: "weekday", dow: [1] } }] }, today) });
    };
    const startEdit = (t) => {
      setEditing(t.id);
      setDraft(cleaningDraftFromTask(t, today));
    };
    const cancel = () => {
      setEditing(null);
      setDraft(null);
    };
    const rollVal = (d) => d.roll === "yes" ? true : d.roll === "no" ? false : void 0;
    const valid = draft && draft.text.trim() && draft.area.trim() && (draft.locked || cleaningRuleFromDraft(draft));
    const withRule = (rules, rule, ruleAlt) => {
      const kept = rules.filter((r) => r.from !== today);
      return [...kept, { from: today, rule, ruleAlt }];
    };
    const save = () => {
      if (!valid) return;
      const rule = draft.locked ? null : cleaningRuleFromDraft(draft);
      const roll = rollVal(draft);
      if (editing === "new") {
        const id = "c" + Date.now();
        cleaning.setJobsCfg({ ...jobs, custom: [...jobs.custom || [], { id, text: draft.text.trim(), area: draft.area.trim(), roll, rules: [{ from: today, rule }] }] });
      } else {
        const t = tasks.find((x) => x.id === editing);
        const cur = cleaningRuleAt(t, today) || t.rules[t.rules.length - 1];
        const changed = !draft.locked && JSON.stringify(rule) !== JSON.stringify(cur.rule);
        if (t.builtin) {
          const e = (jobs.edits || {})[t.id] || {};
          const next = { ...e, text: draft.text.trim(), area: draft.area.trim(), roll };
          if (changed) next.rules = withRule(e.rules || [], rule, void 0);
          cleaning.setJobsCfg({ ...jobs, edits: { ...jobs.edits || {}, [t.id]: next } });
        } else {
          cleaning.setJobsCfg({ ...jobs, custom: (jobs.custom || []).map((c) => c.id !== t.id ? c : { ...c, text: draft.text.trim(), area: draft.area.trim(), roll, rules: changed ? withRule(c.rules, rule, void 0) : c.rules }) });
        }
      }
      cancel();
    };
    const hide = (t) => cleaning.setJobsCfg({ ...jobs, hidden: { ...jobs.hidden || {}, [t.id]: today } });
    const restore = (t) => {
      const h = { ...jobs.hidden || {} };
      delete h[t.id];
      cleaning.setJobsCfg({ ...jobs, hidden: h });
    };
    const reset = (t) => {
      const e = { ...jobs.edits || {} };
      delete e[t.id];
      cleaning.setJobsCfg({ ...jobs, edits: e });
      cancel();
    };
    const removeCustom = (t) => {
      const h = { ...jobs.hidden || {} };
      delete h[t.id];
      cleaning.setJobsCfg({ ...jobs, custom: (jobs.custom || []).filter((c) => c.id !== t.id), hidden: h });
      cancel();
    };
    const visible = tasks.filter((t) => !t.hiddenFrom);
    const hiddenList = tasks.filter((t) => t.hiddenFrom);
    const byArea = {};
    visible.forEach((t) => {
      (byArea[t.area] = byArea[t.area] || []).push(t);
    });
    const editingTask = editing && editing !== "new" ? tasks.find((t) => t.id === editing) : null;
    return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Add jobs, change what or when, or hide ones you don't want. Changes apply from today." }, "Manage jobs"), !open && /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => setOpen(true) }, "Open job list"), open && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Btn, { onClick: startNew }, "+ Add a job"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => {
      setOpen(false);
      cancel();
    } }, "Close")), editing && draft && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${COLORS.green}`, borderRadius: 10, padding: 10, marginTop: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: COLORS.ink } }, editing === "new" ? "New job" : "Edit job"), /* @__PURE__ */ React.createElement(CleaningJobForm, { draft, setDraft, areas }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 } }, /* @__PURE__ */ React.createElement(Btn, { disabled: !valid, onClick: save }, "Save"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: cancel }, "Cancel"), editingTask && editingTask.builtin && editingTask.edited && /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => reset(editingTask) }, "Reset to original"), editingTask && !editingTask.builtin && /* @__PURE__ */ React.createElement(Btn, { tone: "danger", onClick: () => removeCustom(editingTask) }, "Delete for good"))), Object.keys(byArea).sort().map((area) => /* @__PURE__ */ React.createElement("div", { key: area, style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: COLORS.slate, textTransform: "uppercase", letterSpacing: 0.4 } }, area), byArea[area].map((t) => {
      const r = cleaningRuleAt(t, today) || t.rules[t.rules.length - 1];
      return /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", gap: 8, alignItems: "flex-start", padding: "5px 6px", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink } }, t.text, t.edited && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: COLORS.clay, marginLeft: 6 } }, "edited"), !t.builtin && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: COLORS.green, marginLeft: 6 } }, "yours")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft } }, (() => {
        const li = cleaningListInfo(t, today);
        return li ? `${cleaningListLabel(li)} list` : "No list";
      })(), " \xB7 ", cleaningRuleSummary(r.rule))), /* @__PURE__ */ React.createElement("button", { onClick: () => startEdit(t), style: { background: "none", border: "none", cursor: "pointer", color: COLORS.green, fontSize: 12.5, fontWeight: 600 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => hide(t), style: { background: "none", border: "none", cursor: "pointer", color: COLORS.inkSoft, fontSize: 12.5 } }, "hide"));
    }))), hiddenList.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: COLORS.slate, textTransform: "uppercase", letterSpacing: 0.4 } }, "Hidden"), hiddenList.map((t) => /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", gap: 8, padding: "4px 6px", alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 13, color: COLORS.inkSoft } }, t.text), /* @__PURE__ */ React.createElement("button", { onClick: () => restore(t), style: { background: "none", border: "none", cursor: "pointer", color: COLORS.green, fontSize: 12.5, fontWeight: 600 } }, "restore"))))));
  }
  function CleaningTab({ today, cleaning }) {
    const { done, setDone, ticks, setTicks } = cleaning;
    const [openMap, setOpenMap] = useState({});
    if (holidayOn(today)) {
      return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Cleaning"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, "Paused for your holiday until ", fmtDate(HOLIDAY.to), ". The lists come back then, and nothing is owed from while you were away."));
    }
    const groups = cleaningLists(cleaning.allTasks, today, ticks, done);
    const isOpen = (g, i) => openMap[g.label] !== void 0 ? openMap[g.label] : i < 2;
    const toggleJob = (item) => {
      const id = item.task.id;
      if (item.done) {
        const inPer = (d) => d >= item.per.start && d <= item.per.end;
        setTicks({ ...ticks, [id]: (ticks[id] || []).filter((d) => !inPer(d)) });
        const nd = { ...done };
        let changed = false;
        Object.keys(nd).forEach((k) => {
          if (k.startsWith(id + "@") && inPer(nd[k])) {
            delete nd[k];
            changed = true;
          }
        });
        if (changed) setDone(nd);
      } else {
        setTicks({ ...ticks, [id]: [...ticks[id] || [], today] });
      }
    };
    const totalItems = groups.reduce((n, g) => n + g.items.length, 0);
    const totalDone = groups.reduce((n, g) => n + g.items.filter((i) => i.done).length, 0);
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Tick jobs off whenever you do them. Each list starts again when its week, fortnight, month or quarter rolls over." }, "Cleaning"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft } }, totalDone, " of ", totalItems, " done in their current period")), groups.map((g, gi) => {
      const doneCount = g.items.filter((i) => i.done).length;
      const open = isOpen(g, gi);
      const areas = [...new Set(g.items.map((i) => i.task.area))].sort();
      const first = g.items[0];
      const sameRange = g.items.every((i) => i.per.start === first.per.start);
      return /* @__PURE__ */ React.createElement(Card, { key: g.label, style: doneCount === g.items.length ? { borderColor: COLORS.green, background: "#E4F1E4" } : {} }, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: !open, onToggle: () => setOpenMap({ ...openMap, [g.label]: !open }) }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: `${doneCount} of ${g.items.length} done${g.unit !== "once" && sameRange ? ` \xB7 ${fmtDate(first.per.start)} to ${fmtDate(first.per.end)}` : ""}` }, g.label)), open && areas.map((area) => /* @__PURE__ */ React.createElement("div", { key: area, style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: COLORS.slate, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 2 } }, area), g.items.filter((i) => i.task.area === area).sort((a, b) => a.task.text.localeCompare(b.task.text)).map((item) => /* @__PURE__ */ React.createElement("div", { key: item.task.id, style: { display: "flex", alignItems: "flex-start", gap: 8, padding: "5px 6px", borderRadius: 6, background: item.done ? "#A9D6A9" : "transparent" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: item.done, onChange: () => toggleJob(item), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0, marginTop: 2 } }), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: item.done ? COLORS.inkSoft : COLORS.ink, textDecoration: item.done ? "line-through" : "none" } }, item.task.text, item.done && item.doneOn && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.green, marginLeft: 6, textDecoration: "none", display: "inline-block" } }, "done ", fmtDate(item.doneOn)), !item.done && item.last && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginLeft: 6 } }, "last done ", fmtDate(item.last)), !item.done && g.unit === "months" && !sameRange && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginLeft: 6 } }, "until ", fmtDate(item.per.end))))))));
    }), /* @__PURE__ */ React.createElement(CleaningManage, { today, cleaning }));
  }
  var YOGA_DEFAULT_START = "2026-12-19";
  var YOGA_PLAYLIST = [
    ["5 min Yoga for Neck Pain & Tension", "5:37"],
    ["10 min Neck Stretches to Reduce Pain & Stiffness", "10:23"],
    ["15 Minute Neck & Shoulder Stretch - Gentle Therapeutic Yoga", "16:43"],
    ["20 min Neck & Shoulder Yoga Release (NECK & SHOULDER STRETCHES)", "23:33"],
    ["10 min Morning Yoga For Neck & Shoulder Relief \u2013 Day #4 (NECK & SHOULDER STRETCHES)", "12:42"],
    ["10 min Morning Yoga for Neck & Shoulder Relief", "9:48"],
    ["10 min Morning Yoga For Neck & Upper Back Relief \u2013 Day #10 (NECK & BACK YOGA STRETCH)", "12:35"],
    ["10 min Upper Body Yoga Stretch - Beginner Yoga for Neck, Shoulders & Back", "11:35"],
    ["8 min Morning Yoga for Neck, Shoulders & Upper Back - UPPER BODY YOGA STRETCHES", "7:56"],
    ["10 min Neck & Shoulder Yoga Release (NECK & SHOULDER STRETCHES)", "12:07"],
    ["10 min THROAT CHAKRA Morning Yoga - Yoga NECK STRETCHES", "14:40"],
    ["15 min Neck & Shoulder Yoga Release (NECK & SHOULDER STRETCHES)", "14:31"],
    ["45 min Upper Body Yin Yoga - (BACK AND SHOULDERS STRETCH)", "45:25"],
    ["15 min Yoga for Shoulder Flexibility & Mobility - FREE UP YOUR SHOULDERS", "17:12"]
  ];
  function yogaFor(dateStr, yogaSettings) {
    const start = yogaSettings && yogaSettings.start || YOGA_DEFAULT_START;
    let n = daysBetween(start, dateStr);
    if (n < 0) return null;
    for (const sh of yogaSettings && yogaSettings.shifts || []) {
      if (sh.gap) {
        if (dateStr === sh.from) return { gap: true, idx: -1, day: 0, title: "today's stretch moves to tomorrow", length: "" };
        if (dateStr > sh.from) n -= sh.by;
      } else if (dateStr >= sh.from) n -= sh.by;
    }
    if (n < 0) n += 14 * Math.ceil(-n / 14);
    const idx = n % YOGA_PLAYLIST.length;
    return { idx, day: idx + 1, title: YOGA_PLAYLIST[idx][0], length: YOGA_PLAYLIST[idx][1] };
  }
  function pushPlanBack(date, fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings) {
    setFitnessSettings({ ...fitnessSettings, planShifts: [...fitnessSettings.planShifts || [], { from: date, by: 1 }] });
    setYogaSettings({ ...yogaSettings, start: yogaSettings && yogaSettings.start || YOGA_DEFAULT_START, shifts: [...yogaSettings && yogaSettings.shifts || [], { from: date, by: 1, gap: true }] });
  }
  function undoPlanPush(fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings) {
    const ps = fitnessSettings.planShifts || [];
    if (!ps.length) return;
    const last = ps[ps.length - 1];
    setFitnessSettings({ ...fitnessSettings, planShifts: ps.slice(0, -1) });
    setYogaSettings({ ...yogaSettings, shifts: (yogaSettings && yogaSettings.shifts || []).filter((x) => !(x.gap && x.from === last.from)) });
  }
  function PlanPushButtons({ date, today, fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings }) {
    if (!setFitnessSettings || !setYogaSettings || date > today || date < FITNESS_BLOCK4_JUMP_DATE) return null;
    const ps = fitnessSettings.planShifts || [];
    const alreadyGap = ps.some((x) => x.from === date);
    const btn = { background: "none", border: `1px solid ${COLORS.line}`, borderRadius: 6, padding: "5px 9px", fontSize: 12, cursor: "pointer", color: COLORS.ink };
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 8, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 5 } }, "Missed it? Pushing moves the whole plan back a day: the weights, Pilates and yoga pattern and the neck stretch sequence. ", fmtDate(date), " becomes a rest day."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, !alreadyGap && /* @__PURE__ */ React.createElement("button", { onClick: () => pushPlanBack(date, fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings), style: btn }, "Push the plan back a day"), ps.length > 0 && /* @__PURE__ */ React.createElement("button", { onClick: () => undoPlanPush(fitnessSettings, setFitnessSettings, yogaSettings, setYogaSettings), style: btn }, "Undo the last push (", fmtDate(ps[ps.length - 1].from), ")")));
  }
  function YogaTickLine({ date, today, yogaSettings, setYogaSettings, yogaDone, setYogaDone }) {
    const y = yogaFor(date, yogaSettings);
    if (!y) return null;
    if (y.gap) return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 13, color: COLORS.inkSoft } }, "Neck stretch: ", y.title);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "flex-start", gap: 8, marginTop: 8, fontSize: 13.5, color: COLORS.ink } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", disabled: date > today, checked: !!yogaDone[date], onChange: () => setYogaDone({ ...yogaDone, [date]: !yogaDone[date] }), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0, marginTop: 2 } }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Yoga stretch ", y.day, " of ", YOGA_PLAYLIST.length, ":"), " ", y.title, " (", y.length, ")")));
  }
  function YogaFitnessCard({ today, yogaSettings, setYogaSettings, yogaDone, setYogaDone }) {
    const [open, setOpen] = useState(false);
    const todayYoga = yogaFor(today, yogaSettings);
    const start = yogaSettings && yogaSettings.start || YOGA_DEFAULT_START;
    return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Daily yoga stretch"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 4 } }, "One video a day from the playlist \u201C8. Yoga for Neck and Shoulder Release\u201D (Yoga with Kassandra), so all ", YOGA_PLAYLIST.length, " take two weeks, then it starts again. Missed a day? Use \u201CPush the plan back a day\u201D on the Glance fitness card or in \u201CMissed a session?\u201D above: the whole plan and this sequence move along one day."), todayYoga ? /* @__PURE__ */ React.createElement(YogaTickLine, { date: today, today, yogaSettings, yogaDone, setYogaDone }) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginTop: 6 } }, "Starts ", fmtDate(start), "."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Day 1 is"), /* @__PURE__ */ React.createElement("input", { type: "date", value: start, onChange: (e) => e.target.value && setYogaSettings({ ...yogaSettings, start: e.target.value }), style: { fontSize: 13, padding: "5px 8px", border: `1px solid ${COLORS.line}`, borderRadius: 6 } })), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setOpen(!open), style: { background: "none", border: "none", color: COLORS.green, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 } }, open ? "Hide the full 14" : "Show the full 14")), open && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, YOGA_PLAYLIST.map(([t, len], i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, padding: "4px 0", borderTop: `1px solid ${COLORS.line}`, fontSize: 13, fontWeight: todayYoga && todayYoga.idx === i ? 700 : 400, color: COLORS.ink } }, /* @__PURE__ */ React.createElement("span", { style: { minWidth: 20, color: COLORS.inkSoft } }, i + 1, "."), /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, t), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, len)))));
  }
  var RUBY_START = "2026-12-19";
  var RUBY_WEEK = {
    1: { s1: "Strength", s2: "Box search" },
    2: { s1: "Balance and mobility", s2: "Trick session" },
    3: { s1: "Strength", s2: "Room search" },
    4: { s1: "Balance and mobility", s2: "Trick session" },
    5: { s1: "Strength", s2: "Outdoor search in the yard" },
    6: { s1: "Balance and mobility", s2: "Trick session" },
    0: { s1: "Off, or cookie stretches only", s2: "Hide-the-toy" }
  };
  var RUBY_DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function rubyTricksFor(dateStr) {
    const wk = Math.floor(daysBetween(RUBY_START, dateStr) / 7) + 1;
    if (wk <= 3) return "Touch and Chin rest";
    if (wk <= 6) return "Spin and Chin rest (building duration)";
    if (wk <= 9) return "Spin (both directions on cue) and Bow";
    return "all four tricks, a few reps each";
  }
  function rubyPlanFor(dateStr, learning) {
    if (dateStr < RUBY_START) return null;
    const dw = dayOfWeekISO(dateStr);
    const base = RUBY_WEEK[dw];
    if (learning && learning.on) {
      const e1 = dw === 0 ? null : rubyLearnItem(dw % 2 === 1 ? "strength" : "balance", learning);
      const e2 = rubyLearnItem(dw === 0 ? "hide" : dw % 2 === 1 ? "nosework" : "trick", learning);
      return {
        s1: e1 ? `${dw % 2 === 1 ? "Strength" : "Balance and mobility"}: ${e1.name} only` : base.s1,
        s2: `${dw === 0 ? "Hide-the-toy" : dw % 2 === 1 ? "Nosework" : "Trick"}: ${e2.name} only`,
        e1,
        e2,
        learning: true
      };
    }
    return base.s2 === "Trick session" ? { ...base, s2: `Trick session: ${rubyTricksFor(dateStr)}` } : base;
  }
  var RUBY_INTRO = "One 10 minute session a day, two at most, on top of Ruby\u2019s existing two 2 km walks, built around three things: nose and brain work, slow controlled strength and mobility, and getting her from 30 kg to her 27 kg goal, which is the biggest single lever for her joints.";
  var RUBY_RULES = [
    ["Weight first.", "Every training reward comes out of her daily ration. Weigh out the day\u2019s Hill\u2019s i/d kibble in the morning and use part of it for training and puzzles, so the plan adds work without adding calories. Lifelong 25% diet restriction in Labradors delayed and reduced hip and multi-joint osteoarthritis (Kealy et al. 2000; Smith et al. 2006), and in obese dogs that already had osteoarthritis, lameness improved significantly from about 6.1% weight loss (Marshall et al. 2010). Ruby\u2019s 10% target sits above that threshold. [Inference] Ruby has no osteoarthritis diagnosis on record, so the benefit to her is preventive rather than proven."],
    ["Allergies.", "No cheese, dairy or wheat-based treats. Stick to her own kibble, her Prime100 SPD protein, or plain single-protein roo."],
    ["Seizure history.", "Her known trigger is milbemycin, not exercise. [Inference] Overheating and exhaustion are still sensible things to avoid in a dog with a seizure history. Sessions stay short and stop before she is flat."],
    ["Reactivity.", "Brain and strength work happens at home or in the yard. Sniff walks go to quiet places and quiet times so she is not working over threshold."],
    ["Ten minutes, then stop.", "Set a phone timer and finish while she still wants more. Short sessions done most days beat long ones done occasionally."],
    ["Orthopaedic status:", "Ruby has had vet orthopaedic checks and a physio assessment with Kelly, and both found her sound. The full conditioning programme suits her. If anything changes, Kelly is the person to recheck her."]
  ];
  var RUBY_SCHEDULE_NOTE = "Session 1 is the one to keep. Session 2 is a bonus on days you feel like it. Everything else rides on things you already do, so it adds a minute of setup, not time.";
  var RUBY_SCHEDULE = [
    ["Straight after the morning walk", "Session 1: body conditioning (she is already warmed up, so no warm-up needed)", "10 min"],
    ["Anytime indoors, optional", "Session 2: brain game or nosework", "10 min"],
    ["Breakfast", "Prime100 SPD frozen in a Kong or on a lick mat (make several ahead and freeze)", "1 min setup"],
    ["Both walks", "Let her stop and sniff freely for a few minutes in a quiet spot; add any gentle hill on your normal route", "None extra"],
    ["Dinner", "Part of the i/d kibble in a snuffle mat or scattered on the grass", "1 min setup"]
  ];
  var RUBY_HOT_NOTE = "In hot weather, do Session 1 indoors on a non-slip surface, or swap it for a Session 2 brain game.";
  var RUBY_S1_INTRO = "Two 10 minute routines, alternated day to day, done straight after the morning walk on grass or a non-slip mat, with a kibble per rep. Evidence note: there is good peer-reviewed data on how these exercises move joints and work muscles in healthy dogs, but very little on whether they prevent joint disease in a sound dog. [Inference] The case for them is that stronger hindquarters and core support the hips and spine, which is standard rehabilitation reasoning rather than a tested outcome.";
  var RUBY_STRENGTH = [
    "Cookie stretches, 1 minute. Full steps under the balance day below.",
    "Sit-to-stand, 2 minutes. 8 to 10 square sits (both hips tucked, not rolled onto one hip). Standing from a sit takes the hindlimb joints through near-full range under high muscle activation (Ellis et al. 2018).",
    "Cavaletti poles, 2 minutes. 4 to 6 poles, 4 slow passes. Start on the ground, then raise to about hock height: in one study hock-height poles increased range of motion at all joints without increasing limb forces (Clarke et al.), and walking over low obstacles increased elbow, carpal, stifle and tarsal flexion compared with flat walking (AJVR 2010). [Unverified] Pole spacing is often set near the dog\u2019s height at the withers; adjust so she steps cleanly without trotting.",
    "Backing up, 2 minutes. Walk her backwards 2 to 3 metres along a hallway, 3 reps. [Unverified] Common in canine rehab for hindlimb loading; I found no peer-reviewed study measuring it.",
    "Front feet up, 2 minutes. Front paws on a stable step 10 to 15 cm high, hold 10 to 20 seconds, 3 reps. Shifts weight onto the hindquarters.",
    "Cookie stretches again, 1 minute."
  ];
  var RUBY_BALANCE = [
    { t: "Cookie stretches, 1 minute. [Unverified] A standard canine rehab exercise; the steps below are common practice, not taken from a study.", sub: [
      "Set-up: Ruby standing square on a non-slip surface, you kneeling or sitting beside her. Hold one kibble firmly between finger and thumb so she has to nibble at it rather than grab it.",
      "Nose to hip (side bend): start the kibble at her nose, then draw it slowly along her side towards her hip. Her head and neck should curve round while all four feet stay put. Hold 3 to 5 seconds, let her have the kibble. 3 each side.",
      "If she steps round or spins to follow it, lure less far, or stand her alongside a couch or wall so her back end can\u2019t swing away, and lure towards you.",
      "Nose to chest (upper back): draw the kibble from her nose straight down to her chest bone. Hold 3 to 5 seconds. 3 reps.",
      "Nose between front legs (deeper spinal curve): draw the kibble down to the floor between her front feet, then slightly back towards her hind legs. Reward before she sits or lies down. 3 reps.",
      "Keep everything slow. If she snatches, twists quickly or sits, the lure is moving too fast or too far."
    ] },
    { t: "Cavaletti poles, 3 minutes.", sub: [
      "Equipment: 4 to 6 poles about 1 metre long (broom handles, PVC pipe or pool noodles) and supports to lift them (bricks or thick books). Poles should rest loosely on the supports so they roll off if she knocks them, never fixed in place.",
      "Spacing: [Unverified] measure her natural walking stride rather than guessing. Walk her slowly across damp sand or wet grass, measure from one front paw print to the next print of the same paw. Set the poles that distance apart, then adjust by watching her.",
      "Height: weeks 1 and 2 on the ground. Then about 5 cm. Then about her hock height (measure from the floor to the point of her hock).",
      "Walking it: Ruby on lead, you walking beside her, not in front. Hold a kibble or your \u201Ctouch\u201D hand at her nose height to keep her head forward and her pace slow. The aim is one foot landing between each pair of poles, at a walk. Through the poles, turn, come back: that is 2 passes. 4 to 6 passes.",
      "Curve (balance days): set the poles in a fan, closer together on the inside and wider on the outside, and walk her through the middle. Do equal passes in each direction so she bends both ways.",
      "Reading her: if she trots or bounces, slow down and lower your hand. If she keeps knocking poles or takes two at once, the spacing is wrong; adjust it before raising the height. Change only one thing at a time."
    ] },
    "Weight shifts, 2 minutes. Standing square, push gently sideways at hip or shoulder for 2 to 3 seconds so she braces, 5 each side. Later on a cushion or balance disc.",
    "Slow figure-eights around two chairs or cones, 2 minutes. Bends the spine both ways.",
    "Slow stairs, 2 minutes. Up your stairs on lead at a walk, 2 trips, down slowly. [Inference] Incline work raised back and gluteal muscle activity compared with flat ground in a greyhound EMG study."
  ];
  var RUBY_S1_FOOT = "Sunday is off, or cookie stretches only. Progress one thing at a time (more reps, then higher poles, then a wobbly surface), no more than once a week.";
  var RUBY_S2_INTRO = "Nosework is the core of the brain work because it has the best evidence behind it: pet dogs given two weeks of daily nosework became more optimistic in a judgement bias test, while dogs given two weeks of heelwork did not (Duranton and Horowitz 2019). Simply giving dogs more toys did not change activity or optimism in a short-term study (Chan, Arellano and Horowitz 2023), so the engagement comes from the work, not the kit.";
  var RUBY_NOSEWORK_NOTE = "Nosework progression (move up a stage when she succeeds 4 times out of 5):";
  var RUBY_NOSEWORK = [
    "Find it. She watches you drop a kibble, you say \u201Cfind it\u201D, she gets it. Then toss it a little further, then into long grass.",
    "Box search. 3 to 5 cardboard boxes upside down on the floor, kibble under one. Add boxes, then stack and turn them on their sides.",
    "Room search. She waits in another room while you hide kibble at nose height, then low, then slightly raised (on a step, under a chair leg).",
    "Outdoor search. The same in the yard, then on walks along a quiet fence line.",
    "[Speculation] Later, scent pairing. Pair a single target odour (for example a cotton bud with a drop of clove oil in a tin) with food, then search for the tin. This is how formal scent-detection sport starts; worth doing only if she loves stages 1 to 4."
  ];
  var RUBY_GAMES = [
    "Snuffle mat or scatter feeding for part of dinner. Dogs in one study were willing to work a snuffle mat even when the same food sat free in a tray (Rothkoff, Feng and Byosiere 2024).",
    "Frozen Kong or lick mat for breakfast.",
    "Shell game. Three upturned cups, one hides kibble, shuffle slowly.",
    "Which hand. Kibble in one closed fist; reward the paw or nose touch on the right hand.",
    "Hide-the-toy (steps below). This replaces name-the-toy, because in a controlled study only 1 of 34 ordinary family dogs learned two toy names after three months of training (Fugazza et al. 2021).",
    "Tricks that double as body work (steps and schedule under Trick training below): chin rest on your palm (stillness), spin both ways (spinal flexion), bow (front stretch), \u201Ctouch\u201D your hand with her nose (handy for the cavaletti and stairs too).",
    "Free-shaping with a cardboard box: reward anything she does with the box and let her offer new behaviours. Five minutes is plenty; it is tiring."
  ];
  var RUBY_SHAPING_INTRO = "It\u2019s a game where Ruby works out for herself what earns a treat, and you don\u2019t tell her what to do. Put a cardboard box on the floor and say nothing. Every time she does anything with it, you mark it with a word like \u201Cyes\u201D and toss her a kibble. That could be looking at it, sniffing it, nudging it with her nose or putting a paw on it. She starts experimenting to find out what pays, and that\u2019s where the brain work comes from.";
  var RUBY_SHAPING_STEPS = [
    "Put the box down and stand back with a handful of kibble.",
    "To start with, reward anything: a glance at the box, a step towards it.",
    "After a few goes, only reward the more interesting things, like touching it, pawing it or putting her head in.",
    "Stop at 5 minutes. It\u2019s more tiring than it looks."
  ];
  var RUBY_SHAPING_OUTRO = "You don\u2019t have a goal, and there\u2019s no wrong answer. Over several sessions most dogs start offering paws in the box, pushing it around or climbing in.";
  var RUBY_SHAPING_CATCHES = "Two catches. Labradors can get frustrated or bark if they can\u2019t work out what you want, so keep the rewards coming often at the start. And it needs a marker word, said the instant she does the thing and before the treat appears, or she won\u2019t know which action earned it.";
  var RUBY_HIDE_INTRO = "Use a different cue from the kibble searches, such as \u201Cfind your toy\u201D, so she knows which game she is playing. Pick one favourite toy and keep it for this game only, so it stays special.";
  var RUBY_HIDE_STEPS = [
    "The swap. Before any hiding, make sure she will hand the toy over for a kibble. Offer the kibble at her nose while she holds the toy, say \u201Cdrop\u201D as she lets go, reward. Practise until it is easy.",
    "Toss in view. With her waiting (held by collar, behind a baby gate, or in a sit-stay if she has one), toss the toy 1 to 2 metres onto open floor. Say \u201Cfind your toy\u201D and let her go. When she picks it up, praise, swap for a kibble, and give it back for a moment of play.",
    "Partly hidden, she watches. Put the toy half behind a chair leg or under the edge of a cushion while she watches.",
    "Fully hidden, she watches. Put it behind a door, under a towel, or inside a cardboard box while she watches.",
    "Hidden while she cannot see. Shut her in another room or behind a gate, hide it somewhere easy in one room, then let her in with the cue.",
    "Harder spots. Two rooms, then low heights (on the bottom stair, on a low step), under a blanket, or among the boxes from the box search.",
    "Outside. Repeat from step 3 in the yard, which is harder because of competing smells."
  ];
  var RUBY_HIDE_TIPS = [
    "Move up a step when she finds it 4 times out of 5. Five or six hides make a session.",
    "If she gives up, walk her towards the area and let her finish the find herself. Always end on a success.",
    "[Inference] The toy carries her scent and yours, so she can search by smell once she can\u2019t see it. Whether a toy search gives the same benefit as the food searches in the nosework study has not been tested."
  ];
  var RUBY_TRICK_INTRO = "Work on two tricks at once, each two or three times a week, rather than drilling one trick daily. Spaced practice is better supported: laboratory Beagles trained 1 to 2 times a week reached a set training level in fewer sessions than dogs trained daily (Meyer and Ladewig 2008; Demant et al. 2011). [Inference] Fewer sessions is not the same as fewer weeks, and these were lab Beagles learning one task, so treat this as support for rest days, not a precise schedule.";
  var RUBY_TRICK_RULES = [
    "Use one marker word (\u201Cyes\u201D) the instant she does the right thing, then the kibble. The word tells her which action earned it.",
    "About 3 minutes per trick, roughly 10 to 15 rewards, then switch.",
    "Move to the next step when she gets the current one right about 4 times out of 5.",
    "If she gets stuck or frustrated, go back a step and finish on something easy.",
    "Add the cue word only once she is reliably doing the action, saying it just before she does it."
  ];
  var RUBY_TRICK_ORDER = [
    ["Weeks 1 to 3", "Touch", "Chin rest"],
    ["Weeks 4 to 6", "Spin (one direction, then the other)", "Chin rest, building duration"],
    ["Weeks 7 to 9", "Spin, both directions on cue", "Bow"],
    ["After that", "Keep all four going with a few reps each, now and then, and add a new trick when you feel like it", ""]
  ];
  var RUBY_TRICK_NOTE = "Touch comes first because it becomes a lure for everything else, including guiding her over the cavaletti and up the stairs. A trick you have \u201Cfinished\u201D still needs an occasional rep or it fades.";
  var RUBY_TRICK_SESSION = "A trick session (Session 2, 10 minutes): 3 minutes Trick A, 3 minutes Trick B, then 2 to 3 minutes of something she already knows well, so she finishes on a win.";
  var RUBY_TRICKS = [
    ["Touch (nose to your hand)", [
      "Hold a flat palm 5 cm from her nose. She will sniff it: \u201Cyes\u201D, kibble from your other hand. Repeat 10 times.",
      "Move the palm a little left, right, higher and lower so she has to move to touch it.",
      "Add the word \u201Ctouch\u201D as you present your hand.",
      "Increase distance: 30 cm, then 1 metre, then across the room.",
      "Use it: hold your hand ahead of her to lead her over the poles or up the stairs."
    ]],
    ["Chin rest (stillness)", [
      "Sit level with her. Hold one palm flat, just below her chin. Hold kibble in your other hand slightly beyond the flat palm, so she leans forward and lowers her head over it.",
      "The moment her chin touches your palm, even briefly: \u201Cyes\u201D, kibble.",
      "Once she touches readily, wait for the chin to rest for 1 second, then 2, then 3, before saying \u201Cyes\u201D.",
      "Build to 5 to 10 seconds, adding the word \u201Cchin\u201D.",
      "[Unverified] Trainers use this as a cooperative-care behaviour for vet exams, eye drops and ear checks. Useful given Ruby\u2019s ear routine."
    ]],
    ["Spin (spinal flexion)", [
      "With kibble in your hand at her nose, lure her head a quarter-turn to one side: \u201Cyes\u201D, kibble.",
      "Then a half-turn, then a full circle, keeping it slow so she bends through her body instead of skidding.",
      "Repeat the same circle with an empty hand, rewarding from your other hand. This fades the food lure.",
      "Shrink your hand movement to a small circular gesture, and add the word (\u201Cspin\u201D).",
      "Teach the other direction separately, from step 1, with a different word (\u201Ctwirl\u201D). Keep both directions even."
    ]],
    ["Bow (front stretch)", [
      "From a stand, hold kibble at her nose and draw it slowly down and back towards her chest, between her front paws.",
      "The instant her elbows dip and her rear stays up: \u201Cyes\u201D, kibble. Reward early, before she lies all the way down.",
      "If she keeps lying down, rest your other forearm lightly under her belly so her rear stays up, or reward at an earlier stage of the dip.",
      "Build a 1 to 3 second hold.",
      "Lure with an empty hand, then a small downward gesture, and add the word (\u201Cbow\u201D)."
    ]]
  ];
  var RUBY_TRICK_CHECK = "Check progress roughly fortnightly: if a step has not moved in two weeks, break it into smaller steps or swap tricks for a while.";
  var RUBY_ROTATION_NOTE = "Session 1 alternates strength and balance so the same muscles get a day off between harder sessions. Session 2 is optional every day.";
  var RUBY_HEAT_INTRO = "Heat rules. In a review of more than 900,000 UK dogs\u2019 vet records, exercise was the most common trigger of heat-related illness, and exertional heatstroke was as likely to kill as a hot car (Hall, Carter and O\u2019Neill 2020). A companion study found dogs at or above their breed\u2019s average weight had 1.42 times the odds of heat-related illness (reported via a Phys.org news summary of the Scientific Reports paper, a web source). At 30 kg Ruby is in that group until she loses weight.";
  var RUBY_HEAT = [
    "On hot days, skip the conditioning session or move it indoors under air-conditioning, and shorten walks to sniff-only strolls at dawn and after dark.",
    "[Unverified] Pavement check: if you cannot hold the back of your hand on the path for 7 seconds, it is too hot for her paws. Widely repeated guidance; I found no peer-reviewed source.",
    "Stop any session if she is panting hard, lagging, or seeking shade, and give water and cool down."
  ];
  var RUBY_STOP_INTRO = "Stop signs. Drop back a level, and talk to Dr Angus if it persists, if you see:";
  var RUBY_STOP = [
    "limping, or a change in how she sits (rolling onto one hip)",
    "stiffness on rising the morning after a session",
    "reluctance to jump into the car or onto the couch, or to take stairs",
    "licking at a joint, or flinching when touched along the spine or hips"
  ];
  var RUBY_WEEKS_NOTE = "The next few weeks. In a survey of 426 owners whose dogs lost a canine housemate, 86% saw negative changes in the surviving dog, mostly in play, sleep, eating and fearfulness (Uccheddu et al. 2022). [Inference] A predictable daily routine like this one gives Ruby structure while her days change. Keep an eye on her appetite and sleep, because a drop in appetite would also distort her weight-loss numbers, and note any change in how she settles at night now she sleeps without Holly.";
  var RUBY_EQUIP = [
    "Kitchen scale and a daily kibble container (her ration, weighed each morning)",
    "Treat pouch",
    "Snuffle mat and lick mat",
    "Large Kong (or similar) for freezing breakfast",
    "4 to 6 cardboard boxes for searches",
    "4 to 6 cavaletti poles: broom handles or PVC pipe on bricks, or pool noodles, adjustable from ground to hock height",
    "Stable step 10 to 15 cm high: yoga block, aerobic step, or the bottom stair",
    "Two cones or chairs for figure-eights",
    "Non-slip mat or rug for indoor sessions",
    "Later: balance disc or firm cushion",
    "Optional, for scent pairing: small tin with holes, cotton buds, one scent"
  ];
  function RubySection({ title, children, startOpen }) {
    const [open, setOpen] = useState(!!startOpen);
    return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement("button", { onClick: () => setOpen(!open), style: { background: "none", border: "none", padding: 0, width: "100%", textAlign: "left", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", color: COLORS.ink } }, /* @__PURE__ */ React.createElement(SectionTitle, null, title), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontSize: 13 } }, open ? "\u25BE" : "\u25B8")), open && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, lineHeight: 1.5, marginTop: 6 } }, children));
  }
  var RUBY_LEARN_DEFAULT = { on: true, idx: { strength: 0, balance: 0, nosework: 0, trick: 0, hide: 0 } };
  var RUBY_LEARN_LABELS = { strength: "Session 1, strength days", balance: "Session 1, balance and mobility days", nosework: "Session 2, nosework days (Mon, Wed, Fri)", trick: "Session 2, trick days (Tue, Thu, Sat)", hide: "Session 2, Sunday hide-the-toy" };
  function rubyShortName(t) {
    return t.split(/[.:,]/)[0];
  }
  var RUBY_COOKIE = RUBY_BALANCE[0];
  var RUBY_LEARN = {
    strength: [
      { name: "Sit-to-stand", t: RUBY_STRENGTH[1] },
      { name: "Cavaletti poles (flat on the ground to start)", t: RUBY_STRENGTH[2], more: RUBY_BALANCE[1] },
      { name: "Backing up", t: RUBY_STRENGTH[3] },
      { name: "Front feet up", t: RUBY_STRENGTH[4] },
      { name: "Cookie stretches", t: RUBY_COOKIE.t, sub: RUBY_COOKIE.sub }
    ],
    balance: [
      { name: "Cookie stretches", t: RUBY_COOKIE.t, sub: RUBY_COOKIE.sub },
      { name: "Weight shifts", t: RUBY_BALANCE[2] },
      { name: "Slow figure-eights", t: RUBY_BALANCE[3] },
      { name: "Slow stairs", t: RUBY_BALANCE[4] },
      { name: "Cavaletti poles on a curve", t: RUBY_BALANCE[1].t, sub: RUBY_BALANCE[1].sub }
    ],
    nosework: RUBY_NOSEWORK.slice(0, 4).map((t) => ({ name: rubyShortName(t), t })),
    trick: RUBY_TRICKS.map(([name, steps]) => ({ name, t: "", steps })),
    hide: RUBY_HIDE_STEPS.map((t, i) => ({ name: `Step ${i + 1}: ${rubyShortName(t)}`, t }))
  };
  function rubyLearnItem(track, learning) {
    const list = RUBY_LEARN[track];
    const i = ((learning && learning.idx && learning.idx[track] || 0) % list.length + list.length) % list.length;
    return list[i];
  }
  function RubyExerciseDetail({ title, ex }) {
    return /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 0", borderTop: `1px solid ${COLORS.line}`, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, title, ": ", ex.name)), ex.t ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 3 } }, ex.t) : null, ex.sub ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 3 } }, /* @__PURE__ */ React.createElement(RubyList, { items: ex.sub })) : null, ex.steps ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 3 } }, /* @__PURE__ */ React.createElement(RubyList, { items: ex.steps, numbered: true })) : null, ex.more ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600 } }, "Full steps for the poles"), /* @__PURE__ */ React.createElement(RubyList, { items: ex.more.sub })) : null);
  }
  function RubyLearningCard({ rubyLearning, setRubyLearning }) {
    const L = rubyLearning || RUBY_LEARN_DEFAULT;
    const setIdx = (track, v) => {
      const n = RUBY_LEARN[track].length;
      setRubyLearning({ ...L, idx: { ...L.idx, [track]: (v % n + n) % n } });
    };
    return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Learning phase: one exercise per session"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, marginBottom: 8 } }, "While each exercise is new, every session is just one exercise, about 5 minutes, so Ruby learns it properly. She stays on an exercise until you tap \u201CShe has it, next\u201D. Switch this off to go back to the full 10 minute routines below."), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !!L.on, onChange: () => setRubyLearning({ ...L, on: !L.on }), style: { accentColor: COLORS.clay, width: 16, height: 16 } }), /* @__PURE__ */ React.createElement("span", null, "Learning phase is ", L.on ? "on" : "off")), L.on && Object.keys(RUBY_LEARN).map((track) => {
      const list = RUBY_LEARN[track];
      const cur = rubyLearnItem(track, L);
      const i = list.indexOf(cur);
      return /* @__PURE__ */ React.createElement("div", { key: track, style: { padding: "8px 0", borderTop: `1px solid ${COLORS.line}`, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft } }, RUBY_LEARN_LABELS[track]), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "2px 0 6px" } }, i + 1, " of ", list.length, ": ", cur.name), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setIdx(track, i + 1), style: { background: COLORS.green, color: "#fff", border: "none", borderRadius: 6, padding: "6px 10px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" } }, "She has it, next"), /* @__PURE__ */ React.createElement("button", { onClick: () => setIdx(track, i - 1), style: { background: "none", border: `1px solid ${COLORS.line}`, borderRadius: 6, padding: "6px 10px", fontSize: 12.5, cursor: "pointer", color: COLORS.ink } }, "Back one")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 6 } }, "Order: ", list.map((x, j) => j === i ? `[${x.name}]` : x.name).join(" \u2192 ")));
    }));
  }
  function RubyList({ items, numbered }) {
    return /* @__PURE__ */ React.createElement("div", null, items.map((it, i) => {
      const t = typeof it === "string" ? it : it.t;
      const sub = typeof it === "string" ? null : it.sub;
      return /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, flexShrink: 0, minWidth: 16 } }, numbered ? `${i + 1}.` : "\u2022"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, t, sub && sub.map((x, j) => /* @__PURE__ */ React.createElement("div", { key: j, style: { display: "flex", gap: 6, padding: "3px 0 0 4px" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, flexShrink: 0 } }, "\u25E6"), /* @__PURE__ */ React.createElement("span", null, x)))));
    }));
  }
  var RUBY_START_KG = 30;
  var RUBY_GOAL_KG = 27;
  function RubyWeightCard({ today, rubyWeights, setRubyWeights }) {
    const [wDate, setWDate] = useState(today);
    const [wKg, setWKg] = useState("");
    const sorted = [...rubyWeights].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
    const latest = sorted[0];
    const add = () => {
      const kg = parseFloat(wKg);
      if (!wDate || isNaN(kg) || kg <= 0) return;
      const rest = rubyWeights.filter((w) => w.date !== wDate);
      setRubyWeights([...rest, { id: `rw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, date: wDate, kg: Math.round(kg * 10) / 10 }]);
      setWKg("");
    };
    const toGo = latest ? Math.round((latest.kg - RUBY_GOAL_KG) * 10) / 10 : null;
    const lost = latest ? Math.round((RUBY_START_KG - latest.kg) * 10) / 10 : null;
    const pct = latest ? Math.max(0, Math.min(100, Math.round((RUBY_START_KG - latest.kg) / (RUBY_START_KG - RUBY_GOAL_KG) * 100))) : 0;
    return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Ruby\u2019s weight"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 6 } }, "Goal: ", RUBY_GOAL_KG, " kg, from ", RUBY_START_KG, " kg."), latest ? /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink } }, "Latest ", /* @__PURE__ */ React.createElement("b", null, latest.kg, " kg"), " on ", fmtDate(latest.date), ".", " ", toGo > 0 ? `${toGo} kg to go.` : "At or under goal.", lost !== 0 && ` ${lost > 0 ? `Down ${lost} kg` : `Up ${-lost} kg`} from ${RUBY_START_KG} kg.`), /* @__PURE__ */ React.createElement("div", { style: { height: 8, background: COLORS.line, borderRadius: 4, marginTop: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { width: `${pct}%`, height: 8, background: COLORS.green, borderRadius: 4 } })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 2 } }, pct, "% of the way to ", RUBY_GOAL_KG, " kg")) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No weigh-ins yet."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("input", { type: "date", value: wDate, onChange: (e) => setWDate(e.target.value), style: { fontSize: 14, padding: "6px 8px", border: `1px solid ${COLORS.line}`, borderRadius: 6 } }), /* @__PURE__ */ React.createElement("input", { type: "number", inputMode: "decimal", step: "0.1", placeholder: "kg", value: wKg, onChange: (e) => setWKg(e.target.value), style: { width: 70, fontSize: 14, padding: "6px 8px", border: `1px solid ${COLORS.line}`, borderRadius: 6 } }), /* @__PURE__ */ React.createElement("button", { onClick: add, style: { background: COLORS.green, color: "#fff", border: "none", borderRadius: 6, padding: "7px 12px", fontSize: 13, cursor: "pointer" } }, "Add weigh-in")), sorted.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, sorted.map((w, i) => {
      const prev = sorted[i + 1];
      const diff = prev ? Math.round((w.kg - prev.kg) * 10) / 10 : null;
      return /* @__PURE__ */ React.createElement("div", { key: w.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", borderTop: `1px solid ${COLORS.line}`, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("span", null, fmtDate(w.date)), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, w.kg, " kg"), diff !== null && diff !== 0 && /* @__PURE__ */ React.createElement("span", { style: { color: diff < 0 ? COLORS.green : COLORS.danger, marginLeft: 6, fontSize: 12 } }, diff > 0 ? "+" : "", diff)), /* @__PURE__ */ React.createElement("button", { onClick: () => setRubyWeights(rubyWeights.filter((x) => x.id !== w.id)), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 14 } }, "\u2715"));
    })));
  }
  function RubyTab({ rubyLearning, setRubyLearning, today, rubyLog, setRubyLog, rubyEquip, setRubyEquip, rubyWeights, setRubyWeights }) {
    const plan = rubyPlanFor(today, rubyLearning);
    const log = rubyLog[today] || {};
    const toggle = (k) => setRubyLog({ ...rubyLog, [today]: { ...log, [k]: !log[k], [k + "n"]: plan ? k === "s1" ? plan.s1 : plan.s2 : "" } });
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(addDaysISO(today, -i));
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Today (", RUBY_DAY_NAMES[dayOfWeekISO(today)], ")"), plan ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Check, { checked: !!log.s1, onChange: () => toggle("s1"), label: `Session 1: ${plan.s1}`, sub: plan.learning ? "about 5 min, straight after the morning walk" : "10 min, straight after the morning walk" }), /* @__PURE__ */ React.createElement(Check, { checked: !!log.s2, onChange: () => toggle("s2"), label: `Session 2 (optional): ${plan.s2}`, sub: plan.learning ? "about 5 min, anytime indoors" : "10 min, anytime indoors" }), plan.learning && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 13.5, color: COLORS.ink } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, marginBottom: 2 } }, "Today\u2019s exercises, in full"), plan.e1 && /* @__PURE__ */ React.createElement(RubyExerciseDetail, { title: "Session 1", ex: plan.e1 }), /* @__PURE__ */ React.createElement(RubyExerciseDetail, { title: "Session 2", ex: plan.e2 }))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "The plan starts on Sat 19 Dec 2026."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 8 } }, "Last 7 days:", " ", days.map((d) => {
      const l = rubyLog[d] || {};
      return /* @__PURE__ */ React.createElement("span", { key: d, style: { marginRight: 8 } }, RUBY_DAY_NAMES[dayOfWeekISO(d)].slice(0, 3), " ", l.s1 ? "S1\u2713" : "S1\xB7", " ", l.s2 ? "S2\u2713" : "S2\xB7");
    }))), /* @__PURE__ */ React.createElement(RubyLearningCard, { rubyLearning, setRubyLearning }), /* @__PURE__ */ React.createElement(RubySection, { title: "Session 1: Strength day (Mon, Wed, Fri), 10 minutes" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_S1_INTRO), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_STRENGTH, numbered: true })), /* @__PURE__ */ React.createElement(RubySection, { title: "Session 1: Balance and mobility day (Tue, Thu, Sat), 10 minutes" }, /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_BALANCE, numbered: true }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_S1_FOOT)), /* @__PURE__ */ React.createElement(RubySection, { title: "Session 2: brain games and nosework (optional, 10 minutes)" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_S2_INTRO), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, marginBottom: 4 } }, RUBY_NOSEWORK_NOTE), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_NOSEWORK, numbered: true }), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "10px 0 4px" } }, "Other brain games to rotate:"), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_GAMES }), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "12px 0 4px" } }, "Free-shaping with a cardboard box, in more detail"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_SHAPING_INTRO), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 4 } }, "How to run it:"), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_SHAPING_STEPS, numbered: true }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_SHAPING_OUTRO), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_SHAPING_CATCHES)), /* @__PURE__ */ React.createElement(RubySection, { title: "Session 2: Hide-the-toy (Sundays)" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_HIDE_INTRO), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_HIDE_STEPS, numbered: true }), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "10px 0 4px" } }, "Tips:"), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_HIDE_TIPS })), /* @__PURE__ */ React.createElement(RubySection, { title: "Session 2: Trick training (Tue, Thu, Sat)" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 6 } }, RUBY_TRICK_INTRO), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "8px 0 4px" } }, "Rules for every trick:"), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_TRICK_RULES }), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "10px 0 4px" } }, "Order and schedule"), RUBY_TRICK_ORDER.map(([wk, a, b]) => /* @__PURE__ */ React.createElement("div", { key: wk, style: { padding: "5px 0", borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("b", null, wk), ": Trick A: ", a, ".", b ? ` Trick B: ${b}.` : "")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_TRICK_NOTE), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_TRICK_SESSION), RUBY_TRICKS.map(([name, steps]) => /* @__PURE__ */ React.createElement("div", { key: name }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, margin: "12px 0 4px" } }, name), /* @__PURE__ */ React.createElement(RubyList, { items: steps, numbered: true }))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, RUBY_TRICK_CHECK)), /* @__PURE__ */ React.createElement(RubyWeightCard, { today, rubyWeights, setRubyWeights }), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Ruby\u2019s daily enrichment and conditioning plan"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 6 } }, "Prepared Saturday 19 December 2026, 9:08 am ACDT."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, lineHeight: 1.5 } }, RUBY_INTRO)), /* @__PURE__ */ React.createElement(RubySection, { title: "Ground rules for Ruby", startOpen: true }, RUBY_RULES.map(([h, t]) => /* @__PURE__ */ React.createElement("div", { key: h, style: { padding: "3px 0" } }, /* @__PURE__ */ React.createElement("b", null, h), " ", t))), /* @__PURE__ */ React.createElement(RubySection, { title: "Daily schedule" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_SCHEDULE_NOTE), RUBY_SCHEDULE.map(([when, what, time]) => /* @__PURE__ */ React.createElement("div", { key: when, style: { padding: "5px 0", borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600 } }, when), /* @__PURE__ */ React.createElement("div", null, what), /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft, fontSize: 12.5 } }, "Your time: ", time))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, RUBY_HOT_NOTE)), /* @__PURE__ */ React.createElement(RubySection, { title: "Weekly rotation" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, RUBY_ROTATION_NOTE), [1, 2, 3, 4, 5, 6, 0].map((dw) => /* @__PURE__ */ React.createElement("div", { key: dw, style: { padding: "5px 0", borderTop: `1px solid ${COLORS.line}`, fontWeight: dayOfWeekISO(today) === dw ? 700 : 400 } }, RUBY_DAY_NAMES[dw], ": Session 1 ", RUBY_WEEK[dw].s1, ". Session 2, optional: ", RUBY_WEEK[dw].s2, "."))), /* @__PURE__ */ React.createElement(RubySection, { title: "Heat, stop signs and the next few weeks" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 6 } }, RUBY_HEAT_INTRO), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_HEAT }), /* @__PURE__ */ React.createElement("div", { style: { margin: "10px 0 4px" } }, RUBY_STOP_INTRO), /* @__PURE__ */ React.createElement(RubyList, { items: RUBY_STOP }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, RUBY_WEEKS_NOTE)), /* @__PURE__ */ React.createElement(RubySection, { title: "Equipment" }, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 6 } }, "Most of this is already in the house or costs very little."), RUBY_EQUIP.map((t, i) => /* @__PURE__ */ React.createElement(Check, { key: i, checked: !!rubyEquip[i], onChange: () => setRubyEquip({ ...rubyEquip, [i]: !rubyEquip[i] }), label: t }))));
  }
  function RubyGlanceCard({ rubyLearning, viewDate, today, rubyLog, setRubyLog, setTab }) {
    const plan = rubyPlanFor(viewDate, rubyLearning);
    if (!plan) return null;
    const log = rubyLog[viewDate] || {};
    const canTick = viewDate <= today;
    const toggle = (k) => setRubyLog({ ...rubyLog, [viewDate]: { ...log, [k]: !log[k], [k + "n"]: k === "s1" ? plan.s1 : plan.s2 } });
    const allDone = !!log.s1;
    return /* @__PURE__ */ React.createElement(Card, { style: allDone ? { borderColor: COLORS.green, background: "#A9D6A9" } : {} }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Ruby\u2019s session"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 4 } }, plan.learning ? "Did you do Ruby\u2019s session? Learning phase: one exercise per session, about 5 minutes, straight after the morning walk." : "Did you do Ruby\u2019s session? One 10 minute session, straight after the morning walk."), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 8, padding: "3px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", disabled: !canTick, checked: !!log.s1, onChange: () => toggle("s1"), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", null, "Session 1: ", plan.s1)), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 8, padding: "3px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", disabled: !canTick, checked: !!log.s2, onChange: () => toggle("s2"), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", null, "Session 2, optional: ", plan.s2)), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setTab("ruby"), style: { background: "none", border: "none", color: COLORS.green, fontSize: 13, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Open Ruby\u2019s plan \u2192")));
  }
  function WeekTab({ rubyLearning, yogaSettings, yogaDone, rubyLog, cleaning, today, fitnessSettings, fitnessOverrides, fitnessLogs, ziipSettings, ziipDone, skinPlan, ledMaskDone, todos, meals, weeklyPool, todayPicks, poolDone, recurringTasks, recurringDone, weeklyReflections, setWeeklyReflections, focusItems, focusDone, setTab, setViewDate }) {
    const [weekStart, setWeekStart] = useState(mondayOfWeekISO(today));
    const days = Array.from({ length: 7 }, (_, i) => addDaysISO(weekStart, i));
    const shiftWeek = (n) => {
      setWeekStart(addDaysISO(weekStart, n * 7));
    };
    const weeklyTaskTotals = days.reduce(
      (acc, d) => {
        const { total, done } = dailyTaskStats(d, todos, todayPicks, poolDone, recurringTasks, recurringDone);
        return { total: acc.total + total, done: acc.done + done };
      },
      { total: 0, done: 0 }
    );
    const scheduledWorkouts = days.filter((d) => {
      const { regularSession, isPaused } = computeFitnessForDate(d, fitnessSettings, fitnessOverrides);
      return !isPaused && regularSession && regularSession.trim().toLowerCase() !== "rest";
    }).length;
    const completedWorkouts = days.filter((d) => (fitnessLogs || []).some((l) => l.date === d)).length;
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => shiftWeek(-1), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u2039"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 700, color: COLORS.ink } }, fmtDate(days[0]), " \u2013 ", fmtDate(days[6])), /* @__PURE__ */ React.createElement("button", { onClick: () => shiftWeek(1), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u203A")), weekStart !== mondayOfWeekISO(today) && /* @__PURE__ */ React.createElement("button", { onClick: () => setWeekStart(mondayOfWeekISO(today)), style: { background: "none", border: "none", color: COLORS.clay, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 10 } }, "back to this week"), focusItems.length > 0 && /* @__PURE__ */ React.createElement(Card, { style: { background: COLORS.claySoft, borderColor: COLORS.clay } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, fontWeight: 700, color: COLORS.clay, letterSpacing: 0.5, textTransform: "uppercase", marginBottom: 6 } }, "Focus"), focusItems.map((f) => {
      const elapsedDays = days.filter((d) => d <= today);
      const doneCount = elapsedDays.filter((d) => (focusDone[d] || []).includes(f.id)).length;
      return /* @__PURE__ */ React.createElement("div", { key: f.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: COLORS.ink } }, f.text), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft, fontWeight: 600 } }, doneCount, " of ", elapsedDays.length, " day", elapsedDays.length === 1 ? "" : "s"));
    })), days.map((d) => {
      const isRetreatDay = RETREAT_DATES.includes(d);
      const retreat = isRetreatDay ? RETREAT[d] : null;
      const { ziipDayIdx, ziipToday } = computeZiipForDate(d, ziipSettings, ziipDone);
      const { regularSession } = computeFitnessForDate(d, fitnessSettings, fitnessOverrides);
      const appts = (todos || []).filter((t) => t.date === d && (t.source === "calendar" || t.source === "calendar-live" || t.source === "retreat")).sort((a, b) => apptSortKey(a.text).localeCompare(apptSortKey(b.text)));
      const dueRecurring = dueRecurringTasksForDate(d, recurringTasks, recurringDone);
      const mealEntry = meals[d];
      const isToday = d === today;
      const dow = dayOfWeekISO(d);
      const schedule = skinPlan[dow];
      const isExfoliationNight = dow === 4 && !isRetreatDay;
      const isDermNight = isExfoliationNight && isDermaplaneNight(d);
      const extras = skinExtrasForDate(d, isRetreatDay, hasApptOn(todos, d), ziipSettings);
      const hasExfoliatingCleanseAm = schedule.am.some((s) => s.id === "active_cleanse");
      const isNonZiipDay = (!ziipToday || ziipToday.rest) && !(ziipToday && ziipToday.away);
      const ledMaskDoneOnDay = !!ledMaskDone[d];
      return /* @__PURE__ */ React.createElement(
        Card,
        {
          key: d,
          style: { borderColor: isToday ? COLORS.green : isExfoliationNight ? COLORS.clay : COLORS.line, cursor: "pointer" }
        },
        /* @__PURE__ */ React.createElement("div", { onClick: () => {
          setViewDate(d);
          setTab("today");
        } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14.5, fontWeight: 700, color: isToday ? COLORS.green : COLORS.ink } }, fmtDate(d)), isRetreatDay && /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, retreat.theme), !isRetreatDay && isExfoliationNight && /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, isDermNight ? "Dermaplaning night" : "Exfoliation night")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink, marginTop: 4 } }, isRetreatDay ? retreat.training : regularSession), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 3 } }, ziipToday && !ziipToday.rest ? `ZIIP: ${ziipToday.t.map(([n]) => n).join(", ")}` : ziipToday && ziipToday.paused ? "ZIIP: paused" : ziipToday && ziipToday.away ? "ZIIP: away" : "ZIIP: rest", extras.map((x) => ` \xB7 ${x.name}${(ziipDone[d] || {})[x.name] ? " \u2713" : ""}`).join(""), isNonZiipDay && ` \xB7 LED mask${ledMaskDoneOnDay ? " \u2713" : ""}`), !isRetreatDay && (hasExfoliatingCleanseAm || isExfoliationNight) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: isExfoliationNight ? COLORS.clay : COLORS.inkSoft, marginTop: 3, fontWeight: isExfoliationNight ? 700 : 400 } }, "Skin \u2014 ", [hasExfoliatingCleanseAm && "AM: Exfoliating cleanse", isExfoliationNight && (isDermNight ? "PM: Dermaplaning night" : "PM: Exfoliation night")].filter(Boolean).join(" \xB7 ")), yogaFor(d, yogaSettings) && !isRetreatDay && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 3 } }, yogaFor(d, yogaSettings).gap ? "Neck stretch: pushed a day" : `Yoga ${yogaFor(d, yogaSettings).day}/${YOGA_PLAYLIST.length}: ${yogaFor(d, yogaSettings).title} (${yogaFor(d, yogaSettings).length})`, yogaDone[d] ? " \u2713" : ""), rubyPlanFor(d) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 3 } }, "Ruby: ", (rubyLog[d] || {}).s1 && (rubyLog[d] || {}).s1n ? rubyLog[d].s1n : rubyPlanFor(d, rubyLearning).s1, (rubyLog[d] || {}).s1 ? " \u2713" : "", " \xB7 ", (rubyLog[d] || {}).s2 && (rubyLog[d] || {}).s2n ? rubyLog[d].s2n : rubyPlanFor(d, rubyLearning).s2, (rubyLog[d] || {}).s2 ? " \u2713" : ""), appts.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.clay, marginTop: 3 } }, appts.map((a) => a.text).join(" \xB7 ")), dueRecurring.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.slate, marginTop: 3 } }, dueRecurring.map((r) => {
          const rf = recurringRolledFrom(r, d);
          return rf ? `${r.text} (from ${fmtDate(rf)})` : r.text;
        }).join(" \xB7 ")), mealEntry && mealEntry.dinner && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 3 } }, "Dinner: ", mealEntry.dinner), isRetreatDay && !mealEntry && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginTop: 3 } }, "Dinner: ", retreat.dinner))
      );
    }), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Task and workout counts are automatic \u2014 the rest is up to you." }, "Weekly reflection"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink, marginBottom: 10, lineHeight: 1.7 } }, /* @__PURE__ */ React.createElement("div", null, weeklyTaskTotals.total > 0 ? `${weeklyTaskTotals.done} of ${weeklyTaskTotals.total} tasks done this week` : "No tasks tracked this week"), /* @__PURE__ */ React.createElement("div", null, completedWorkouts, " of ", scheduledWorkouts, " scheduled workout", scheduledWorkouts === 1 ? "" : "s", " completed")), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: weeklyReflections[weekStart] || "",
        onChange: (e) => setWeeklyReflections({ ...weeklyReflections, [weekStart]: e.target.value }),
        placeholder: "How did this week go?",
        rows: 5,
        style: { width: "100%", fontFamily: "inherit", fontSize: 14, padding: 10, borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card, color: COLORS.ink, resize: "vertical", boxSizing: "border-box" }
      }
    )));
  }
  function migrateLogEntry(l) {
    if (l.id && l.source) {
      return l.source === "manual" ? { ...l, id: l.id.replace(/^manual-/, "fitbit-"), source: "fitbit" } : l;
    }
    const rawSource = l.weightSource || l.bodyFatSource || "fitbit";
    const source = rawSource === "manual" ? "fitbit" : rawSource;
    const { weightSource, bodyFatSource, ...rest } = l;
    return { ...rest, id: `${source}-${l.date}`, source };
  }
  function mergeWeightLogEntry(existing, incoming) {
    const merged = { ...existing };
    let changed = false;
    for (const key of Object.keys(incoming)) {
      if (["id", "date", "source"].includes(key)) continue;
      if (merged[key] === void 0 && incoming[key] !== void 0) {
        merged[key] = incoming[key];
        changed = true;
      }
    }
    return { merged, changed };
  }
  function applySourceImport(logs, incomingById) {
    const byId = {};
    logs.forEach((l) => {
      byId[l.id] = l;
    });
    let newCount = 0;
    let enrichedCount = 0;
    const touchedDates = [];
    for (const incoming of Object.values(incomingById)) {
      const existing = byId[incoming.id];
      if (!existing) {
        byId[incoming.id] = incoming;
        newCount++;
        touchedDates.push(incoming.date);
      } else {
        const { merged, changed } = mergeWeightLogEntry(existing, incoming);
        if (changed) {
          byId[incoming.id] = merged;
          enrichedCount++;
          touchedDates.push(incoming.date);
        }
      }
    }
    const result = Object.values(byId).sort((a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source));
    return { result, newCount, enrichedCount, touchedDates };
  }
  function addTrendKeys(data, keys) {
    const out = data.map((d) => ({ ...d }));
    for (const key of keys) {
      const pts = out.filter((d) => typeof d[key] === "number" && d.iso);
      if (pts.length < 2) continue;
      const t0 = Date.parse(pts[0].iso + "T00:00:00Z");
      const xs = pts.map((d) => (Date.parse(d.iso + "T00:00:00Z") - t0) / 864e5);
      const ys = pts.map((d) => d[key]);
      const n = pts.length;
      const mx = xs.reduce((a, b) => a + b, 0) / n;
      const my = ys.reduce((a, b) => a + b, 0) / n;
      let num = 0, den = 0;
      for (let i = 0; i < n; i++) {
        num += (xs[i] - mx) * (ys[i] - my);
        den += (xs[i] - mx) * (xs[i] - mx);
      }
      if (den === 0) continue;
      const slope = num / den;
      pts.forEach((d, i) => {
        d["t_" + key] = Math.round((my + slope * (xs[i] - mx)) * 100) / 100;
      });
    }
    return out;
  }
  var trendLineEl = (data, key, color, label) => data.some((d) => d["t_" + key] !== void 0) ? /* @__PURE__ */ React.createElement(Line, { key: "t_" + key, type: "linear", dataKey: "t_" + key, stroke: "#000000", strokeWidth: 2, strokeDasharray: color === COLORS.slate ? "2 4" : "7 4", dot: false, connectNulls: true, name: label + " trend" }) : null;
  function trendChange(rows, field) {
    const withValue = rows.filter((r) => r[field] !== void 0 && r[field] !== null).slice().sort((a, b) => a.date.localeCompare(b.date));
    if (withValue.length < 2) return null;
    const first = withValue[0];
    const last = withValue[withValue.length - 1];
    return { firstVal: first[field], lastVal: last[field], firstDate: first.date, lastDate: last.date, change: last[field] - first[field] };
  }
  function TrendChangeLine({ rows, field, unit, label }) {
    const c = trendChange(rows, field);
    if (!c) return null;
    const arrow = c.change > 0 ? "\u25B2" : c.change < 0 ? "\u25BC" : "\u2013";
    const sign = c.change > 0 ? "+" : "";
    return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 6 } }, label ? `${label}: ` : "", arrow, " ", sign, c.change.toFixed(1), unit, " since ", fmtDate(c.firstDate), " (", c.firstVal, unit, " \u2192 ", c.lastVal, unit, ")");
  }
  function WeightTab({ logs: rawLogs, setLogs, segmentalMuscleLogs, setSegmentalMuscleLogs, weightGoal, setWeightGoal }) {
    const logs = (() => {
      const byId = {};
      for (const raw of rawLogs.map(migrateLogEntry)) {
        const existing = byId[raw.id];
        byId[raw.id] = existing ? mergeWeightLogEntry(existing, raw).merged : raw;
      }
      return Object.values(byId).sort((a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source));
    })();
    const [weight, setWeight] = useState("");
    const [bodyFat, setBodyFat] = useState("");
    const [muscleMass, setMuscleMass] = useState("");
    const [date, setDate] = useState(todayISO());
    const [showFull, setShowFull] = useState(false);
    const [fullValues, setFullValues] = useState({});
    const [openDetail, setOpenDetail] = useState(null);
    const setFullField = (key, val) => setFullValues({ ...fullValues, [key]: val });
    const add = () => {
      if (!weight) return;
      const entry = { id: `fitbit-${date}`, date, source: "fitbit", weight: parseFloat(weight) };
      if (bodyFat) entry.bodyFat = parseFloat(bodyFat);
      if (muscleMass) entry.muscleMass = parseFloat(muscleMass);
      RENPHO_FIELDS.forEach((f) => {
        if (fullValues[f.key]) entry[f.key] = parseFloat(fullValues[f.key]);
      });
      const next = [...logs.filter((l) => l.id !== entry.id), entry].sort((a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source));
      setLogs(next);
      setWeight("");
      setBodyFat("");
      setMuscleMass("");
      setFullValues({});
    };
    const remove = (id) => setLogs(logs.filter((l) => l.id !== id));
    const [trendRange, setTrendRange] = useState("7");
    const [trendCustomStart, setTrendCustomStart] = useState("");
    const [trendCustomEnd, setTrendCustomEnd] = useState("");
    const trendStartDate = (() => {
      if (trendRange === "all") return null;
      if (trendRange === "custom") return trendCustomStart || null;
      return addDaysISO(todayISO(), -parseInt(trendRange, 10));
    })();
    const trendEndDate = trendRange === "custom" ? trendCustomEnd || todayISO() : todayISO();
    const trendLogs = logs.filter((l) => (!trendStartDate || l.date >= trendStartDate) && l.date <= trendEndDate);
    const buildSourceSplitData = (field) => {
      return trendLogs.filter((l) => l[field] !== void 0).map((l) => {
        const point = { date: l.date.slice(5), iso: l.date };
        point[l.source] = l[field];
        return point;
      });
    };
    const weightTrendData = addTrendKeys(buildSourceSplitData("weight"), ["renpho", "fitbit"]);
    const bodyFatTrendData = addTrendKeys(buildSourceSplitData("bodyFat"), ["renpho", "fitbit"]);
    const hasSource = (data, src) => data.some((d) => d[src] !== void 0);
    const METRIC_PICKER_FIELDS = [
      { key: "bodyFat", label: "Body fat %", unit: "%" },
      ...RENPHO_FIELDS.filter((f) => !["musclePct", "skeletalMusclePct", "skeletalMuscleMass"].includes(f.key))
    ];
    const [selectedMetric, setSelectedMetric] = useState(METRIC_PICKER_FIELDS[0].key);
    const selectedField = METRIC_PICKER_FIELDS.find((f) => f.key === selectedMetric);
    const metricTrendData = trendLogs.filter((l) => l.source === "renpho" && l[selectedMetric] !== void 0).map((l) => ({ date: l.date.slice(5), iso: l.date, value: l[selectedMetric] }));
    const metricTrendWithLine = addTrendKeys(metricTrendData, ["value"]);
    const [segImporting, setSegImporting] = useState(false);
    const [segError, setSegError] = useState("");
    const [segResult, setSegResult] = useState("");
    const importSegmentalCsv = async (file) => {
      setSegImporting(true);
      setSegError("");
      setSegResult("");
      try {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) throw new Error("File looks empty.");
        const header = lines[0].split(",").map((h) => h.trim());
        const dateIdx = header.findIndex((h) => /date/i.test(h));
        const laIdx = header.findIndex((h) => /left arm/i.test(h));
        const raIdx = header.findIndex((h) => /right arm/i.test(h));
        const trIdx = header.findIndex((h) => /trunk/i.test(h));
        const llIdx = header.findIndex((h) => /left leg/i.test(h));
        const rlIdx = header.findIndex((h) => /right leg/i.test(h));
        if (dateIdx === -1) throw new Error("Couldn't find a 'Date' column.");
        const byDate = {};
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(",").map((c) => c.trim());
          const rawDate = cols[dateIdx];
          let isoDate = null;
          if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
            isoDate = rawDate;
          } else {
            const m = rawDate && rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (m) isoDate = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
          }
          if (!isoDate) continue;
          const entry = { id: "seg-" + isoDate, date: isoDate };
          if (laIdx !== -1 && cols[laIdx]) entry.leftArm = parseFloat(cols[laIdx]);
          if (raIdx !== -1 && cols[raIdx]) entry.rightArm = parseFloat(cols[raIdx]);
          if (trIdx !== -1 && cols[trIdx]) entry.trunk = parseFloat(cols[trIdx]);
          if (llIdx !== -1 && cols[llIdx]) entry.leftLeg = parseFloat(cols[llIdx]);
          if (rlIdx !== -1 && cols[rlIdx]) entry.rightLeg = parseFloat(cols[rlIdx]);
          byDate[isoDate] = entry;
        }
        if (Object.keys(byDate).length === 0) {
          setSegError("No usable rows found \u2014 check the CSV has Date, Left Arm, Right Arm, Trunk, Left Leg and Right Leg columns.");
          return;
        }
        const existingByDate = {};
        segmentalMuscleLogs.forEach((l) => {
          existingByDate[l.date] = l;
        });
        let newCount = 0, updatedCount = 0;
        Object.values(byDate).forEach((e) => {
          if (existingByDate[e.date]) updatedCount++;
          else newCount++;
          existingByDate[e.date] = e;
        });
        const merged = Object.values(existingByDate).sort((a, b) => a.date.localeCompare(b.date));
        setSegmentalMuscleLogs(merged);
        const parts = [];
        if (newCount) parts.push(`${newCount} new day(s)`);
        if (updatedCount) parts.push(`${updatedCount} day(s) updated`);
        setSegResult(parts.join(", ") + ".");
      } catch (e) {
        setSegError("Couldn't read that file: " + (e && e.message ? e.message : String(e)));
      } finally {
        setSegImporting(false);
      }
    };
    const segmentalRangeLogs = segmentalMuscleLogs.filter((l) => (!trendStartDate || l.date >= trendStartDate) && l.date <= trendEndDate);
    const armsTrendData = addTrendKeys(segmentalRangeLogs.filter((l) => l.leftArm !== void 0 || l.rightArm !== void 0).map((l) => ({ date: l.date.slice(5), iso: l.date, leftArm: l.leftArm, rightArm: l.rightArm })), ["leftArm", "rightArm"]);
    const legsTrendData = addTrendKeys(segmentalRangeLogs.filter((l) => l.leftLeg !== void 0 || l.rightLeg !== void 0).map((l) => ({ date: l.date.slice(5), iso: l.date, leftLeg: l.leftLeg, rightLeg: l.rightLeg })), ["leftLeg", "rightLeg"]);
    const trunkTrendData = addTrendKeys(segmentalRangeLogs.filter((l) => l.trunk !== void 0).map((l) => ({ date: l.date.slice(5), iso: l.date, trunk: l.trunk })), ["trunk"]);
    const muscleMassPairData = addTrendKeys(trendLogs.filter((l) => l.source === "renpho" && (l.muscleMass !== void 0 || l.skeletalMuscleMass !== void 0)).map((l) => ({ date: l.date.slice(5), iso: l.date, muscleMass: l.muscleMass, skeletalMuscleMass: l.skeletalMuscleMass })), ["muscleMass", "skeletalMuscleMass"]);
    const musclePctPairData = addTrendKeys(trendLogs.filter((l) => l.source === "renpho" && (l.musclePct !== void 0 || l.skeletalMusclePct !== void 0)).map((l) => ({ date: l.date.slice(5), iso: l.date, musclePct: l.musclePct, skeletalMusclePct: l.skeletalMusclePct })), ["musclePct", "skeletalMusclePct"]);
    const hasField = (data, field) => data.some((d) => d[field] !== void 0);
    const chartData = logs.map((l) => ({ date: l.date.slice(5), weight: l.weight }));
    const current = logs.length ? logs[logs.length - 1].weight : null;
    const progress = current ? Math.max(0, Math.min(100, (72 - current) / (72 - weightGoal) * 100)) : 0;
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Progress"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "72kg \u2192"), /* @__PURE__ */ React.createElement(Input, { type: "number", step: "0.1", value: weightGoal, onChange: (e) => setWeightGoal(parseFloat(e.target.value) || 0), style: { width: 70, padding: "4px 8px", fontSize: 12.5 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "kg goal")), /* @__PURE__ */ React.createElement("div", { style: { height: 8, background: COLORS.line, borderRadius: 4, overflow: "hidden", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { height: "100%", width: `${progress}%`, background: COLORS.green } })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft } }, current ? `${current}kg current \xB7 ${(current - weightGoal).toFixed(1)}kg to go` : "Log a weight to see progress")), logs.length > 1 && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Trend"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, [["7", "7 days"], ["30", "30 days"], ["90", "90 days"], ["365", "1 year"], ["all", "All time"], ["custom", "Custom"]].map(([val, label]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: val,
        onClick: () => setTrendRange(val),
        style: {
          padding: "5px 12px",
          borderRadius: 999,
          fontSize: 12.5,
          cursor: "pointer",
          fontFamily: "inherit",
          border: `1px solid ${trendRange === val ? COLORS.green : COLORS.line}`,
          background: trendRange === val ? COLORS.green : "transparent",
          color: trendRange === val ? "#fff" : COLORS.inkSoft
        }
      },
      label
    ))), trendRange === "custom" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: trendCustomStart, onChange: (e) => setTrendCustomStart(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, alignSelf: "center" } }, "to"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: trendCustomEnd, onChange: (e) => setTrendCustomEnd(e.target.value), style: { width: 150 } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11.5, marginBottom: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "\u25CF RENPHO"), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.slate } }, "\u25CF Fitbit")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 10, marginBottom: 4 } }, "Weight (kg)"), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "weight", unit: "kg", label: "RENPHO" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "fitbit"), field: "weight", unit: "kg", label: "Fitbit" }), weightTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 200 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: weightTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 1", "dataMax + 1"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), /* @__PURE__ */ React.createElement(ReferenceLine, { y: weightGoal, stroke: COLORS.gold, strokeDasharray: "4 4" }), hasSource(weightTrendData, "renpho") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "renpho", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasSource(weightTrendData, "fitbit") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "fitbit", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(weightTrendData, "renpho", COLORS.clay, "RENPHO"), trendLineEl(weightTrendData, "fitbit", COLORS.slate, "Fitbit")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No weight readings in this range."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 16, marginBottom: 4 } }, "Body fat %"), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "bodyFat", unit: "%", label: "RENPHO" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "fitbit"), field: "bodyFat", unit: "%", label: "Fitbit" }), bodyFatTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 200 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: bodyFatTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 1", "dataMax + 1"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), hasSource(bodyFatTrendData, "renpho") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "renpho", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasSource(bodyFatTrendData, "fitbit") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "fitbit", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(bodyFatTrendData, "renpho", COLORS.clay, "RENPHO"), trendLineEl(bodyFatTrendData, "fitbit", COLORS.slate, "Fitbit")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "No body fat readings in this range.")), (segmentalMuscleLogs.length > 0 || logs.some((l) => l.source === "renpho")) && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Segmental muscle"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("label", { style: { display: "inline-block", background: COLORS.green, color: "#fff", borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, cursor: "pointer" } }, segImporting ? "Importing\u2026" : "Choose segmental muscle CSV", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "file",
        accept: ".csv,text/csv",
        style: { display: "none" },
        disabled: segImporting,
        onChange: (e) => {
          if (e.target.files[0]) importSegmentalCsv(e.target.files[0]);
        }
      }
    )), segError && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.danger } }, segError), segResult && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.green, fontWeight: 600 } }, "\u2713 ", segResult)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginBottom: 4 } }, "Arms (kg)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11.5, marginBottom: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "\u25CF Left"), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.slate } }, "\u25CF Right")), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: segmentalRangeLogs, field: "leftArm", unit: "kg", label: "Left" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: segmentalRangeLogs, field: "rightArm", unit: "kg", label: "Right" }), armsTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 180 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: armsTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 0.2", "dataMax + 0.2"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), hasField(armsTrendData, "leftArm") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "leftArm", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasField(armsTrendData, "rightArm") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "rightArm", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(armsTrendData, "leftArm", COLORS.clay, "Left arm"), trendLineEl(armsTrendData, "rightArm", COLORS.slate, "Right arm")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No arm readings in this range."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 16, marginBottom: 4 } }, "Legs (kg)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11.5, marginBottom: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "\u25CF Left"), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.slate } }, "\u25CF Right")), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: segmentalRangeLogs, field: "leftLeg", unit: "kg", label: "Left" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: segmentalRangeLogs, field: "rightLeg", unit: "kg", label: "Right" }), legsTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 180 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: legsTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 0.2", "dataMax + 0.2"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), hasField(legsTrendData, "leftLeg") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "leftLeg", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasField(legsTrendData, "rightLeg") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "rightLeg", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(legsTrendData, "leftLeg", COLORS.clay, "Left leg"), trendLineEl(legsTrendData, "rightLeg", COLORS.slate, "Right leg")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No leg readings in this range."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 16, marginBottom: 4 } }, "Trunk (kg)"), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: segmentalRangeLogs, field: "trunk", unit: "kg" }), trunkTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 180 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: trunkTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 0.5", "dataMax + 0.5"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "trunk", stroke: COLORS.green, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(trunkTrendData, "trunk", COLORS.green, "Trunk")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No trunk readings in this range."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 16, marginBottom: 4 } }, "Muscle mass, whole body (kg)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11.5, marginBottom: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "\u25CF Muscle mass"), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.slate } }, "\u25CF Skeletal muscle mass")), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "muscleMass", unit: "kg", label: "Muscle mass" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "skeletalMuscleMass", unit: "kg", label: "Skeletal muscle mass" }), muscleMassPairData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 180 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: muscleMassPairData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 0.5", "dataMax + 0.5"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), hasField(muscleMassPairData, "muscleMass") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "muscleMass", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasField(muscleMassPairData, "skeletalMuscleMass") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "skeletalMuscleMass", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(muscleMassPairData, "muscleMass", COLORS.clay, "Muscle mass"), trendLineEl(muscleMassPairData, "skeletalMuscleMass", COLORS.slate, "Skeletal muscle mass")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, "No whole-body muscle mass readings in this range."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 16, marginBottom: 4 } }, "Muscle %, whole body"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11.5, marginBottom: 4, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "\u25CF Muscle %"), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.slate } }, "\u25CF Skeletal muscle %")), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "musclePct", unit: "%", label: "Muscle %" }), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: "skeletalMusclePct", unit: "%", label: "Skeletal muscle %" }), musclePctPairData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 180 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: musclePctPairData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 1", "dataMax + 1"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), hasField(musclePctPairData, "musclePct") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "musclePct", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), hasField(musclePctPairData, "skeletalMusclePct") && /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "skeletalMusclePct", stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }), trendLineEl(musclePctPairData, "musclePct", COLORS.clay, "Muscle %"), trendLineEl(musclePctPairData, "skeletalMusclePct", COLORS.slate, "Skeletal muscle %")))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "No whole-body muscle % readings in this range.")), logs.length > 1 && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "RENPHO detail trend"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, METRIC_PICKER_FIELDS.map((f) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: f.key,
        onClick: () => setSelectedMetric(f.key),
        style: {
          padding: "5px 12px",
          borderRadius: 999,
          fontSize: 12,
          cursor: "pointer",
          fontFamily: "inherit",
          border: `1px solid ${selectedMetric === f.key ? COLORS.clay : COLORS.line}`,
          background: selectedMetric === f.key ? COLORS.clay : "transparent",
          color: selectedMetric === f.key ? "#fff" : COLORS.inkSoft
        }
      },
      f.label
    ))), /* @__PURE__ */ React.createElement(TrendChangeLine, { rows: trendLogs.filter((l) => l.source === "renpho"), field: selectedMetric, unit: selectedField.unit }), metricTrendData.length ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 200 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: metricTrendWithLine }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 1", "dataMax + 1"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, { formatter: (v) => `${v}${selectedField.unit}` }), /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "value", stroke: COLORS.clay, strokeWidth: 2, dot: { r: 3 }, connectNulls: true, name: selectedField.label }), trendLineEl(metricTrendWithLine, "value", COLORS.slate, selectedField.label)))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, 'No "', selectedField.label, '" readings in this range.')), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Log entry (Fitbit)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: date, onChange: (e) => setDate(e.target.value) }), /* @__PURE__ */ React.createElement(Input, { type: "number", step: "0.1", placeholder: "kg", value: weight, onChange: (e) => setWeight(e.target.value), style: { width: 80 } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(Input, { type: "number", step: "0.1", placeholder: "body fat %", value: bodyFat, onChange: (e) => setBodyFat(e.target.value), style: { width: 100 } }), /* @__PURE__ */ React.createElement(Input, { type: "number", step: "0.1", placeholder: "muscle mass kg", value: muscleMass, onChange: (e) => setMuscleMass(e.target.value), style: { width: 120 } })), /* @__PURE__ */ React.createElement("button", { onClick: () => setShowFull(!showFull), style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0, marginBottom: showFull ? 10 : 0 } }, showFull ? "\u2212 hide full RENPHO fields" : "+ add full RENPHO reading"), showFull && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10, padding: "10px", background: COLORS.greenSoft, borderRadius: 8 } }, RENPHO_FIELDS.map((f) => /* @__PURE__ */ React.createElement("div", { key: f.key, style: { width: "31%", minWidth: 96 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: COLORS.inkSoft, marginBottom: 2 } }, f.label, f.unit ? ` (${f.unit})` : ""), /* @__PURE__ */ React.createElement(
      Input,
      {
        type: "number",
        step: "0.1",
        value: fullValues[f.key] || "",
        onChange: (e) => setFullField(f.key, e.target.value),
        style: { width: "100%", padding: "6px 8px", fontSize: 12.5 }
      }
    )))), /* @__PURE__ */ React.createElement(Btn, { onClick: add }, "Add")), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "History"), [...logs].reverse().map((l) => {
      const extraKeys = RENPHO_FIELDS.filter((f) => f.key !== "bmi" && l[f.key] !== void 0);
      const hasBmiOnly = l.bmi !== void 0 && extraKeys.length === 0;
      const detailOpen = openDetail === l.id;
      const sourceLabel = l.source === "renpho" ? "RENPHO" : "Fitbit";
      const sourceColor = l.source === "renpho" ? COLORS.clay : COLORS.slate;
      return /* @__PURE__ */ React.createElement("div", { key: l.id, style: { padding: "6px 0", borderBottom: `1px solid ${COLORS.line}`, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", null, fmtDate(l.date), " ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color: sourceColor, border: `1px solid ${sourceColor}`, borderRadius: 4, padding: "1px 5px", marginLeft: 4 } }, sourceLabel)), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 10, alignItems: "center" } }, l.weight, "kg", /* @__PURE__ */ React.createElement("button", { onClick: () => remove(l.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "remove"))), (l.bodyFat || l.muscleMass) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 2 } }, l.bodyFat ? `${l.bodyFat}% body fat` : "", l.bodyFat && l.muscleMass ? " \xB7 " : "", l.muscleMass ? `${l.muscleMass}kg muscle mass` : ""), hasBmiOnly && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 2 } }, "BMI: ", l.bmi), extraKeys.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => setOpenDetail(detailOpen ? null : l.id), style: { background: "none", border: "none", color: COLORS.green, fontSize: 11, cursor: "pointer", padding: 0, marginTop: 3 } }, detailOpen ? "hide full reading" : "full RENPHO reading \u2192"), detailOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 5, paddingLeft: 8, borderLeft: `2px solid ${COLORS.line}`, display: "flex", flexWrap: "wrap", gap: "2px 14px" } }, (l.bmi !== void 0 ? [{ key: "bmi", label: "BMI", unit: "" }, ...extraKeys] : extraKeys).map((f) => /* @__PURE__ */ React.createElement("div", { key: f.key, style: { fontSize: 11.5, color: COLORS.inkSoft } }, f.label, ": ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.ink } }, l[f.key], f.unit))))));
    })));
  }
  function PauseRestartForm({ pause, settings, setSettings, today, logChange }) {
    const weekLabel = (w) => {
      let before = 0;
      for (let i = 0; i < BLOCK_WEEKS.length; i++) {
        if (w < before + BLOCK_WEEKS[i]) return `${BLOCKS[i].name}, week ${w - before + 1}`;
        before += BLOCK_WEEKS[i];
      }
      return `week ${w + 1}`;
    };
    const leftWeek = Math.max(0, Math.floor(daysBetween(settings.startDate, fitnessEffectiveDate(addDaysISO(pause.from, -1), settings).eff) / 7));
    const options = [{ key: "left", week: leftWeek, label: `Where I left off (${weekLabel(leftWeek)})` }];
    [1, 2, 3, 4].forEach((n) => {
      if (leftWeek - n >= 0) options.push({ key: "back" + n, week: leftWeek - n, label: `${n} week${n > 1 ? "s" : ""} back (${weekLabel(leftWeek - n)})` });
    });
    let acc = 0;
    BLOCK_WEEKS.forEach((bw, i) => {
      options.push({ key: "block" + i, week: acc, label: `Start of ${BLOCKS[i].name}` });
      acc += bw;
    });
    const [choice, setChoice] = useState("left");
    const [restartDate, setRestartDate] = useState(addDaysISO(pause.to, 1) > today ? addDaysISO(pause.to, 1) : today);
    const [pilatesBack, setPilatesBack] = useState(0);
    const restart = () => {
      const opt = options.find((o) => o.key === choice) || options[0];
      if (!restartDate || restartDate <= pause.from) return;
      const resume = { date: restartDate, week: opt.week, pilatesBack: Math.max(0, parseInt(pilatesBack) || 0), label: opt.label };
      setSettings({ ...settings, pauses: (settings.pauses || []).map((x) => x.from === pause.from && x.to === pause.to ? { ...x, resume } : x) });
      logChange(`Restarted training on ${fmtDate(restartDate)} at: ${opt.label}${resume.pilatesBack ? `, Pilates back ${resume.pilatesBack} extra sessions` : ""}`);
    };
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, padding: 10, borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.ink, marginBottom: 8 } }, "Training stays paused until you restart it. When you're back, choose where to pick up:"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Restart on"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: restartDate, onChange: (e) => setRestartDate(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement(Select, { value: choice, onChange: (e) => setChoice(e.target.value), style: { minWidth: 220 } }, options.map((o) => /* @__PURE__ */ React.createElement("option", { key: o.key, value: o.key }, o.label)))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Pilates: go back an extra"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "0", step: "1", value: pilatesBack, onChange: (e) => setPilatesBack(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "sessions (8 = one full level)")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 8 } }, "Whole programme weeks, lined up with your weekdays, so Monday is still a Monday session. The pick-up point moves Pilates along with everything else."), /* @__PURE__ */ React.createElement(Btn, { onClick: restart }, "Restart training"));
  }
  function FitnessTab({ yogaSettings, setYogaSettings, yogaDone, setYogaDone, settings, setSettings, fitnessOverrides, setFitnessOverrides, fitnessChangeLog, setFitnessChangeLog, logs, setLogs, ironLogs, setIronLogs, ironEquipment, setIronEquipment, ironSubstitutions, setIronSubstitutions, ironNotes, setIronNotes, today, isRetreatDay, regularSession, block, blockIdx, weekNum, dayInBlock }) {
    const [note, setNote] = useState("");
    const [ironDay, setIronDay] = useState(1);
    const [openHistory, setOpenHistory] = useState(null);
    const [showC25KPlan, setShowC25KPlan] = useState(false);
    const [openBlockOverview, setOpenBlockOverview] = useState(null);
    const [logDate, setLogDate] = useState(today);
    const logDateIsRetreat = RETREAT_DATES.includes(logDate);
    const logDateInfo = computeFitnessForDate(logDate, settings, fitnessOverrides);
    const retreat = logDateIsRetreat ? RETREAT[logDate] : null;
    const sessionLabel = retreat ? retreat.training : logDateInfo.regularSession;
    const isOverridden = !retreat && logDateInfo.isOverridden;
    const isIronSession = /iron/i.test(sessionLabel);
    const [swapDateA, setSwapDateA] = useState(today);
    const [swapDateB, setSwapDateB] = useState(addDaysISO(today, 1));
    const [singleDate, setSingleDate] = useState(today);
    const [singleSessionChoice, setSingleSessionChoice] = useState("");
    const sessionForDate = (d) => computeFitnessForDate(d, settings, fitnessOverrides).regularSession;
    const logChange = (text) => {
      const entry = { id: "chg-" + Date.now(), at: (/* @__PURE__ */ new Date()).toISOString(), text };
      setFitnessChangeLog([entry, ...fitnessChangeLog || []].slice(0, 50));
    };
    const swapTwoDates = () => {
      if (!swapDateA || !swapDateB || swapDateA === swapDateB) return;
      const sessionA = sessionForDate(swapDateA);
      const sessionB = sessionForDate(swapDateB);
      setFitnessOverrides({ ...fitnessOverrides, [swapDateA]: sessionB, [swapDateB]: sessionA });
      logChange(`Swapped ${fmtDate(swapDateA)} (was "${sessionA}") with ${fmtDate(swapDateB)} (was "${sessionB}")`);
    };
    const applySingleOverride = () => {
      if (!singleDate) return;
      if (!singleSessionChoice) {
        const previous = fitnessOverrides[singleDate];
        const next = { ...fitnessOverrides };
        delete next[singleDate];
        setFitnessOverrides(next);
        if (previous) logChange(`Reset ${fmtDate(singleDate)} back to its scheduled session (was "${previous}")`);
      } else {
        const previous = sessionForDate(singleDate);
        setFitnessOverrides({ ...fitnessOverrides, [singleDate]: singleSessionChoice });
        logChange(`Changed ${fmtDate(singleDate)} from "${previous}" to "${singleSessionChoice}"`);
      }
    };
    const clearOverride = (d) => {
      const previous = fitnessOverrides[d];
      const next = { ...fitnessOverrides };
      delete next[d];
      setFitnessOverrides(next);
      if (previous) logChange(`Reset ${fmtDate(d)} back to its scheduled session (was "${previous}")`);
    };
    const overrideDates = Object.keys(fitnessOverrides).sort();
    const [pauseFrom, setPauseFrom] = useState(addDaysISO(today, 1));
    const [pauseTo, setPauseTo] = useState(addDaysISO(today, 7));
    const [pauseError, setPauseError] = useState("");
    const addPause = () => {
      if (!pauseFrom || !pauseTo || pauseTo < pauseFrom) return;
      const clash = sortedFitnessPauses(settings).find((p) => pauseFrom <= (p.resume ? addDaysISO(p.resume.date, -1) : fitnessPauseIsLong(p) ? "9999-12-31" : p.to) && pauseTo >= p.from);
      if (clash) {
        setPauseError(`That overlaps the pause starting ${fmtDate(clash.from)} \u2014 remove or finish that one first.`);
        return;
      }
      setPauseError("");
      setSettings({ ...settings, pauses: [...settings.pauses || [], { from: pauseFrom, to: pauseTo }] });
      logChange(`Paused training ${fmtDate(pauseFrom)} \u2013 ${fmtDate(pauseTo)}`);
    };
    const removePause = (p) => {
      setSettings({ ...settings, pauses: (settings.pauses || []).filter((x) => !(x.from === p.from && x.to === p.to)) });
      logChange(`Removed the pause ${fmtDate(p.from)} \u2013 ${fmtDate(p.to)}`);
    };
    const undoRestart = (p) => {
      setSettings({ ...settings, pauses: (settings.pauses || []).map((x) => x.from === p.from && x.to === p.to ? { from: x.from, to: x.to } : x) });
      logChange(`Undid the restart after the ${fmtDate(p.from)} \u2013 ${fmtDate(p.to)} pause`);
    };
    const logToday = (status = "done") => {
      const next = [...logs.filter((l) => l.date !== logDate), { date: logDate, session: sessionLabel, note, status }];
      setLogs(next.sort((a, b) => a.date.localeCompare(b.date)));
      setNote("");
    };
    const todayEntry = logs.find((l) => l.date === logDate);
    const doneToday = !!todayEntry && (todayEntry.status || "done") === "done";
    const skippedToday = !!todayEntry && todayEntry.status === "skipped";
    const skippedSessions = logs.filter((l) => l.status === "skipped").sort((a, b) => b.date.localeCompare(a.date));
    const markSkippedDone = (date) => {
      setLogs(logs.map((l) => l.date === date && l.status === "skipped" ? { ...l, status: "done" } : l));
    };
    const dismissSkipped = (date) => {
      setLogs(logs.filter((l) => !(l.date === date && l.status === "skipped")));
    };
    const ironData = IRON_DAYS[ironDay];
    const lastEntryFor = (name) => {
      const hist = ironLogs[name] || [];
      return hist.length ? hist[hist.length - 1] : null;
    };
    const saveExercise = (name, weight) => {
      if (!weight) return;
      const hist = ironLogs[name] || [];
      const withoutLogDate = hist.filter((h) => h.date !== logDate);
      const next = [...withoutLogDate, { date: logDate, weight }].sort((a, b) => a.date.localeCompare(b.date));
      setIronLogs({ ...ironLogs, [name]: next });
    };
    const equipDefault = (equip) => equip === "B" ? "Barbell" : equip === "DB" ? "Dumbbell" : "";
    const setEquip = (name, val) => setIronEquipment({ ...ironEquipment, [name]: val });
    const [editingSubFor, setEditingSubFor] = useState(null);
    const [subInputValue, setSubInputValue] = useState("");
    const startEditSub = (name) => {
      setEditingSubFor(name);
      setSubInputValue(ironSubstitutions[name] || "");
    };
    const saveSub = (name) => {
      const val = subInputValue.trim();
      const next = { ...ironSubstitutions };
      if (val) next[name] = val;
      else delete next[name];
      setIronSubstitutions(next);
      setEditingSubFor(null);
    };
    const resetSub = (name) => {
      const next = { ...ironSubstitutions };
      delete next[name];
      setIronSubstitutions(next);
    };
    const setExerciseNote = (name, val) => setIronNotes({ ...ironNotes, [name]: val });
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Missed a session?"), /* @__PURE__ */ React.createElement(PlanPushButtons, { date: today, today, fitnessSettings: settings, setFitnessSettings: setSettings, yogaSettings, setYogaSettings })), /* @__PURE__ */ React.createElement(YogaFitnessCard, { today, yogaSettings, setYogaSettings, yogaDone, setYogaDone }), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, logDate === today ? "Today's session" : `Session for ${fmtDate(logDate)}`), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Logging for"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: logDate, onChange: (e) => setLogDate(e.target.value), style: { width: 150 } }), logDate !== today && /* @__PURE__ */ React.createElement("button", { onClick: () => setLogDate(today), style: { background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 12 } }, "back to today")), /* @__PURE__ */ React.createElement(Pill, null, retreat ? "Retreat override" : `${logDateInfo.block.name} \xB7 Week ${logDateInfo.weekNum}`), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 15, color: COLORS.ink } }, sessionLabel), isOverridden && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 11.5, color: COLORS.clay } }, "Changed from the regular rotation."), !retreat && (PILATES_ALL_OPTIONS.includes(sessionLabel) || sessionLabel === PILATES_PRE_ROTATION_FALLBACK) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Change this day's Pilates session"), /* @__PURE__ */ React.createElement(
      Select,
      {
        value: sessionLabel,
        onChange: (e) => {
          if (e.target.value === sessionLabel) return;
          setFitnessOverrides({ ...fitnessOverrides, [logDate]: e.target.value });
          logChange(`Changed ${fmtDate(logDate)}'s Pilates session from "${sessionLabel}" to "${e.target.value}"`);
        },
        style: { minWidth: 220 }
      },
      /* @__PURE__ */ React.createElement("option", { value: PILATES_PRE_ROTATION_FALLBACK }, PILATES_PRE_ROTATION_FALLBACK),
      /* @__PURE__ */ React.createElement("optgroup", { label: "Level 4" }, PILATES_LEVEL4_SERIES.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))),
      /* @__PURE__ */ React.createElement("optgroup", { label: "Level 5" }, PILATES_LEVEL5_SERIES.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))),
      /* @__PURE__ */ React.createElement("optgroup", { label: "Level 6" }, PILATES_LEVEL6_SERIES.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s)))
    )), !doneToday && !skippedToday ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "Notes (how it felt overall)", value: note, onChange: (e) => setNote(e.target.value), style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(Btn, { onClick: () => logToday("done") }, "Log done"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => logToday("skipped") }, "Skip (come back later)"))) : doneToday ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 13, color: COLORS.green } }, "\u2713 Logged for ", logDate === today ? "today" : fmtDate(logDate)) : /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 13, color: COLORS.clay, display: "flex", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("span", null, "\u26A0 Skipped \u2014 on your list to revisit"), /* @__PURE__ */ React.createElement("button", { onClick: () => logToday("done"), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12.5, fontWeight: 600 } }, "mark done now"))), skippedSessions.length > 0 && /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.gold, background: COLORS.claySoft } }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Skipped \u2014 come back to these"), skippedSessions.map((l) => /* @__PURE__ */ React.createElement("div", { key: l.date, style: { display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, fmtDate(l.date)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink } }, l.session), l.note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 2 } }, l.note)), /* @__PURE__ */ React.createElement("button", { onClick: () => markSkippedDone(l.date), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 600 } }, "mark done"), /* @__PURE__ */ React.createElement("button", { onClick: () => dismissSkipped(l.date), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "dismiss")))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Training blocks"), BLOCKS.map((b, bi) => {
      const open = openBlockOverview === bi;
      const isCurrent = bi === blockIdx;
      return /* @__PURE__ */ React.createElement("div", { key: b.name, style: { borderBottom: `1px solid ${COLORS.line}`, padding: "8px 0" } }, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: !open, onToggle: () => setOpenBlockOverview(open ? null : bi) }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flex: 1 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 700, color: isCurrent ? COLORS.green : COLORS.ink } }, b.name), isCurrent && /* @__PURE__ */ React.createElement(Pill, null, "current"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginLeft: "auto" } }, b.weeks))), open && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingLeft: 18 } }, b.days.map((d, di) => /* @__PURE__ */ React.createElement("div", { key: di, style: { display: "flex", gap: 8, padding: "3px 0", fontSize: 13 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 34, flexShrink: 0, color: COLORS.inkSoft, fontWeight: 600 } }, WEEKDAY_NAMES[di === 6 ? 0 : di + 1].slice(0, 3)), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.ink } }, d === "__PILATES_ROTATION__" ? "Pilates \u2014 Nell Hoess (Level 4/5/6 rotation)" : d === "__PILATES_BLOCK4__" ? "Pilates \u2014 Nell Hoess Levels 5 and 6 (5A was Sun 20 Dec), then the Move With Issy reformer challenge (17 classes), then Level 4; Tue/Thu/Sat" : d === "__CYCLING_BLOCK4__" ? "Cycling \u2014 one ROUVY session a week, starting back at the first plan (Back to Basics, then Get Fitter, then Level Up)" : d === "__C25K_ROTATION__" ? "C25K progressive run + same-day stretch/yoga (see Couch to 5K plan \u2014 varies weekly)" : d === "__IRON_BLOCK1__" ? "Iron Series \u2014 Caroline Girvan (Mon/Wed/Fri, Days 1\u201330 over 6 weeks \u2014 see full plan)" : d === "__CYCLING_BLOCK2__" ? 'Cycling \u2014 ROUVY 12 weeks from 9 Nov: "Back to Basics" (2 wks), "Get Fitter" (4 wks), "Level Up" (6 wks) (Mon/Wed/Fri \u2014 see full plan)' : d === "__IRON_BLOCK2_FULLBODY__" ? "Iron Series Full Body \u2014 same day each week, see full plan" : d === "__IRON_BLOCK4__" ? "Iron Series \u2014 Caroline Girvan, in order from Day 1 (Mon, Wed, Fri)" : d))), b.days.includes("__PILATES_BLOCK4__") && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 8, borderTop: `1px solid ${COLORS.line}`, fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("a", { href: ISSY_PLAYLIST_URL, target: "_blank", rel: "noreferrer", style: { color: COLORS.green, fontWeight: 600 } }, "Open the Move With Issy reformer playlist"), /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft, marginTop: 3 } }, "The 17 classes are a queue: once Nell Hoess Levels 5 and 6 are done, each Pilates slot takes the next class. Class 12 needs dumbbells and Class 4 uses the box.")), b.days.includes("__C25K_ROTATION__") && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 8, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setShowC25KPlan(!showC25KPlan), style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, showC25KPlan ? "\u25BE" : "\u25B8", " View full Couch to 5K plan (9 weeks)"), showC25KPlan && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, C25K_PROGRAM.map((wk, wi) => /* @__PURE__ */ React.createElement("div", { key: wi, style: { marginBottom: 10, paddingBottom: 8, borderBottom: wi < C25K_PROGRAM.length - 1 ? `1px solid ${COLORS.line}` : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginBottom: 3 } }, "Week ", wi + 1), Array.isArray(wk) ? wk.map((dayText, di2) => /* @__PURE__ */ React.createElement("div", { key: di2, style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 2 } }, /* @__PURE__ */ React.createElement("b", { style: { color: COLORS.ink } }, ["Mon", "Wed", "Fri"][di2], ":"), " ", dayText, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "+ ", RUN_DAY_FOLLOWUP[di2]))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 2 } }, /* @__PURE__ */ React.createElement("b", { style: { color: COLORS.ink } }, "Mon:"), " ", wk, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "+ ", RUN_DAY_FOLLOWUP[0])), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 2 } }, /* @__PURE__ */ React.createElement("b", { style: { color: COLORS.ink } }, "Wed:"), " ", wk, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "+ ", RUN_DAY_FOLLOWUP[1])), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 2 } }, /* @__PURE__ */ React.createElement("b", { style: { color: COLORS.ink } }, "Fri:"), " ", wk, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay } }, "+ ", RUN_DAY_FOLLOWUP[2])))))))));
    })), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Swap two days"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 3 } }, "Date A"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: swapDateA, onChange: (e) => setSwapDateA(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 3, maxWidth: 150 } }, sessionForDate(swapDateA))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 3 } }, "Date B"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: swapDateB, onChange: (e) => setSwapDateB(e.target.value) }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 3, maxWidth: 150 } }, sessionForDate(swapDateB))), /* @__PURE__ */ React.createElement(Btn, { onClick: swapTwoDates }, "Swap")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginTop: 16, marginBottom: 4 } }, "Or just change one day (no second date affected)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: singleDate, onChange: (e) => setSingleDate(e.target.value) }), /* @__PURE__ */ React.createElement(Select, { value: singleSessionChoice, onChange: (e) => setSingleSessionChoice(e.target.value), style: { minWidth: 200 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 Reset to scheduled \u2014"), BLOCKS.map((b) => /* @__PURE__ */ React.createElement("optgroup", { key: b.name, label: b.name }, b.days.flatMap((d) => d === "__PILATES_ROTATION__" ? PILATES_ALL_OPTIONS : d === "__PILATES_BLOCK4__" ? [...PILATES_ALL_OPTIONS, ...PILATES_ISSY_SERIES] : d === "__CYCLING_BLOCK4__" ? ROUVY_RESTART_SLOTS : d === "__C25K_ROTATION__" ? C25K_PROGRAM.flatMap((w) => Array.isArray(w) ? w : [w]) : d === "__IRON_BLOCK1__" || d === "__IRON_BLOCK2_FULLBODY__" || d === "__IRON_BLOCK4__" ? Object.keys(IRON_DAYS).map((n) => `Iron Series Day ${n} \u2014 ${IRON_DAYS[n].title} (30 min)`) : d === "__CYCLING_BLOCK2__" ? [...ROUVY_BACK_TO_BASICS.flat(), ...ROUVY_GET_FITTER_SLOTS, ...ROUVY_LEVEL_UP.flat()] : [d]).map((d) => /* @__PURE__ */ React.createElement("option", { key: d, value: d }, d))))), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: applySingleOverride }, "Save")), overrideDates.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, paddingTop: 12, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 6 } }, "Active swaps / overrides"), overrideDates.map((d) => /* @__PURE__ */ React.createElement("div", { key: d, style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, fmtDate(d)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink } }, fitnessOverrides[d])), /* @__PURE__ */ React.createElement("button", { onClick: () => clearOverride(d), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "reset"))))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Going away? Add the dates. Up to 14 days is a holiday: those days are skipped (not counted as missed, streak untouched) and the first day back is whatever the schedule says for that day. Longer than 14 days is a total pause: the programme stays frozen until you tell it how to restart \u2014 where you left off, a few weeks back, or the start of a block." }, "Pause for a holiday"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "From"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: pauseFrom, onChange: (e) => setPauseFrom(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "to (last day away)"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: pauseTo, onChange: (e) => setPauseTo(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement(Btn, { onClick: addPause, disabled: !pauseFrom || !pauseTo || pauseTo < pauseFrom }, "Add pause")), pauseError && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.danger, marginBottom: 6 } }, pauseError), sortedFitnessPauses(settings).map((p) => {
      const long = fitnessPauseIsLong(p);
      const days = daysBetween(p.from, p.to) + 1;
      return /* @__PURE__ */ React.createElement("div", { key: p.from + p.to, style: { padding: "8px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink } }, fmtDate(p.from), " \u2013 ", fmtDate(p.to), " (", days, " days) \xB7 ", long ? "total pause" : "holiday"), !long && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Back on ", fmtDate(addDaysISO(p.to, 1)), ": ", computeFitnessForDate(addDaysISO(p.to, 1), settings, fitnessOverrides).regularSession), long && p.resume && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Restarted ", fmtDate(p.resume.date), ": ", p.resume.label, p.resume.pilatesBack ? ` \xB7 Pilates back ${p.resume.pilatesBack} extra` : "")), long && p.resume && /* @__PURE__ */ React.createElement("button", { onClick: () => undoRestart(p), style: { background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 12 } }, "undo restart"), /* @__PURE__ */ React.createElement("button", { onClick: () => removePause(p), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "remove")), long && !p.resume && /* @__PURE__ */ React.createElement(PauseRestartForm, { pause: p, settings, setSettings, today, logChange }));
    })), (settings.pushes || []).length > 0 && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Sessions you missed and pushed along their sequence from the Today tab (\u2715 then 'Push sequence along'). Undoing one puts every later session of that type back where it was." }, "Pushed sessions"), (settings.pushes || []).slice().sort().map((d) => {
      const slot = fitnessTrackSlot(d, settings);
      const next = slot ? nextFitnessSlotDate(d, settings) : null;
      return /* @__PURE__ */ React.createElement("div", { key: d, style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, fmtDate(d), next ? ` \u2192 ${fmtDate(next)}` : ""), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink } }, computeFitnessForDate(d, settings, {}).scheduledSession)), /* @__PURE__ */ React.createElement("button", { onClick: () => setSettings({ ...settings, pushes: (settings.pushes || []).filter((x) => x !== d) }), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "undo push"));
    })), isIronSession && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Weeks 1\u20136 exercise reference \u2014 pick the Iron day this session matches." }, "Iron Series exercises"), /* @__PURE__ */ React.createElement(Select, { value: ironDay, onChange: (e) => setIronDay(parseInt(e.target.value)), style: { marginBottom: 10 } }, Object.entries(IRON_DAYS).map(([k, v]) => /* @__PURE__ */ React.createElement("option", { key: k, value: k }, "Day ", k, " \u2014 ", v.title))), ironData.exercises.map((ex, i) => {
      const isTuple = Array.isArray(ex);
      const name = isTuple ? ex[0] : ex;
      const sheetEquip = isTuple ? ex[1] : "";
      const start = isTuple ? ex[2] : "";
      const last = lastEntryFor(name);
      const todayEntry2 = (ironLogs[name] || []).find((h) => h.date === logDate);
      const hist = ironLogs[name] || [];
      const historyOpen = openHistory === name;
      const equipValue = ironEquipment[name] !== void 0 ? ironEquipment[name] : equipDefault(sheetEquip);
      const displayName = ironSubstitutions[name] || name;
      const editingSub = editingSubFor === name;
      return /* @__PURE__ */ React.createElement("div", { key: ironDay + "-" + i + "-" + logDate, style: { padding: "8px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6 } }, /* @__PURE__ */ React.createElement("div", null, editingSub ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
        Input,
        {
          value: subInputValue,
          onChange: (e) => setSubInputValue(e.target.value),
          placeholder: name,
          onKeyDown: (e) => {
            if (e.key === "Enter") saveSub(name);
            if (e.key === "Escape") setEditingSubFor(null);
          },
          autoFocus: true,
          style: { fontSize: 13.5, width: 200 }
        }
      ), /* @__PURE__ */ React.createElement("button", { onClick: () => saveSub(name), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingSubFor(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, color: COLORS.ink } }, displayName), ironSubstitutions[name] && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: COLORS.inkSoft, marginLeft: 6 } }, "(sheet says: ", name, ")"), /* @__PURE__ */ React.createElement("button", { onClick: () => startEditSub(name), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11, marginLeft: 8 } }, "swap exercise"), ironSubstitutions[name] && /* @__PURE__ */ React.createElement("button", { onClick: () => resetSub(name), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 11, marginLeft: 6 } }, "reset"))), start && /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontSize: 11.5 } }, "start: ", start)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 5, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
        Input,
        {
          id: "w-" + i + "-" + ironDay + "-" + logDate,
          placeholder: "weight",
          defaultValue: todayEntry2 ? todayEntry2.weight : "",
          onBlur: (e) => saveExercise(name, e.target.value),
          style: { width: 80, padding: "6px 8px", fontSize: 13 }
        }
      ), /* @__PURE__ */ React.createElement(Select, { value: equipValue, onChange: (e) => setEquip(name, e.target.value), style: { padding: "6px 8px", fontSize: 12.5 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Equipment"), /* @__PURE__ */ React.createElement("option", { value: "Dumbbell" }, "Dumbbell"), /* @__PURE__ */ React.createElement("option", { value: "Barbell" }, "Barbell"), /* @__PURE__ */ React.createElement("option", { value: "Bodyweight" }, "Bodyweight"), /* @__PURE__ */ React.createElement("option", { value: "Band" }, "Band"), /* @__PURE__ */ React.createElement("option", { value: "Kettlebell" }, "Kettlebell")), last && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "last: ", last.weight, " (", fmtDate(last.date), ")"), hist.length > 0 && /* @__PURE__ */ React.createElement("button", { onClick: () => setOpenHistory(historyOpen ? null : name), style: { background: "none", border: "none", color: COLORS.green, fontSize: 11, cursor: "pointer", marginLeft: "auto", padding: 0 } }, historyOpen ? "hide" : `history (${hist.length})`)), /* @__PURE__ */ React.createElement(
        Input,
        {
          placeholder: "Notes (form cues, why you swapped it, etc.)",
          defaultValue: ironNotes[name] || "",
          onBlur: (e) => setExerciseNote(name, e.target.value),
          style: { width: "100%", marginTop: 6, fontSize: 12.5, padding: "5px 8px" }
        }
      ), historyOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, paddingLeft: 8, borderLeft: `2px solid ${COLORS.line}` } }, (() => {
        const chartData = [...hist].map((h) => ({ date: h.date, weight: parseFloat(h.weight) })).filter((h) => !isNaN(h.weight)).sort((a, b) => a.date.localeCompare(b.date)).map((h) => ({ date: h.date.slice(5), weight: h.weight }));
        return chartData.length > 1 ? /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 140, marginBottom: 8 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: chartData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 10, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 10, stroke: COLORS.inkSoft, domain: ["dataMin - 2", "dataMax + 2"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "weight", stroke: COLORS.green, strokeWidth: 2, dot: { r: 3 }, connectNulls: true })))) : null;
      })(), [...hist].reverse().map((h, hi) => /* @__PURE__ */ React.createElement("div", { key: hi, style: { fontSize: 11.5, color: COLORS.inkSoft, padding: "2px 0" } }, fmtDate(h.date), ": ", h.weight))));
    })), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Block settings"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, marginBottom: 6 } }, "Block 1 start date (used to calculate week/day)"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: settings.startDate, onChange: (e) => setSettings({ ...settings, startDate: e.target.value }) })), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, block.name), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginBottom: 8 } }, block.weeks), block.days.map((d, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 8, padding: "6px 0", borderBottom: `1px solid ${COLORS.line}`, fontSize: 13.5 } }, /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, width: 18 } }, i + 1), /* @__PURE__ */ React.createElement("span", { style: { color: i === dayInBlock && !isRetreatDay ? COLORS.green : COLORS.ink, fontWeight: i === dayInBlock && !isRetreatDay ? 700 : 400 } }, d === "__PILATES_BLOCK4__" ? "Pilates \u2014 Nell Hoess Level 5, then Level 6, then Issy (Tue, Thu, Sat)" : d === "__CYCLING_BLOCK4__" ? "Cycling \u2014 one ROUVY session a week, from the first plan" : d === "__IRON_BLOCK4__" ? "Iron Series \u2014 Caroline Girvan, from Day 1 (Mon, Wed, Fri)" : d === "__PILATES_ROTATION__" ? "Pilates \u2014 Nell Hoess (Level 4/5/6 rotation)" : d.startsWith("__") ? d.replace(/__/g, "").replace(/_/g, " ").toLowerCase() : d)))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Recent history"), [...logs].reverse().slice(0, 10).map((l) => /* @__PURE__ */ React.createElement("div", { key: l.date, style: { padding: "6px 0", borderBottom: `1px solid ${COLORS.line}`, fontSize: 13 } }, /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft, fontSize: 11.5 } }, fmtDate(l.date)), /* @__PURE__ */ React.createElement("div", null, l.session), l.note && /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft, fontSize: 12 } }, l.note)))));
  }
  function SkinTab({ todos, today, isRetreatDay, ziipSettings, setZiipSettings, ziipToday, ziipDayIdx, ziipPlanName, ziipPlanLength, ziipDone, setZiipDone, amDone, setAmDone, pmDone, setPmDone, skinPlan, setSkinPlan, ledMaskDone, setLedMaskDone, skinPurchases, setSkinPurchases }) {
    const [resumeDraft, setResumeDraft] = useState("");
    const retreat = isRetreatDay ? RETREAT[today] : null;
    const dow = dayOfWeekISO(today);
    const schedule = skinPlan[dow];
    const isExfoliationNight = dow === 4;
    const isDermNight = isExfoliationNight && isDermaplaneNight(today) && !retreat;
    const skinExtras = skinExtrasForDate(today, !!retreat, hasApptOn(todos, today), ziipSettings);
    const isNonZiipDay = (!ziipToday || ziipToday.rest) && !(ziipToday && ziipToday.away);
    const ledMaskDoneToday = !!ledMaskDone[today];
    const toggleZiip = (item) => {
      const key = today;
      const cur = ziipDone[key] || {};
      setZiipDone({ ...ziipDone, [key]: { ...cur, [item]: !cur[item] } });
    };
    const toggleAm = (id) => {
      const cur = amDone[today] || {};
      setAmDone({ ...amDone, [today]: { ...cur, [id]: !cur[id] } });
    };
    const togglePm = (id) => {
      const cur = pmDone[today] || {};
      setPmDone({ ...pmDone, [today]: { ...cur, [id]: !cur[id] } });
    };
    const toggleLedMask = () => setLedMaskDone({ ...ledMaskDone, [today]: !ledMaskDoneToday });
    const [newPurchaseText, setNewPurchaseText] = useState("");
    const addSkinPurchase = () => {
      if (!newPurchaseText.trim()) return;
      setSkinPurchases([...skinPurchases, { id: "sp-" + Date.now(), text: newPurchaseText.trim(), done: false }]);
      setNewPurchaseText("");
    };
    const toggleSkinPurchase = (id) => setSkinPurchases(skinPurchases.map((p) => p.id === id ? { ...p, done: !p.done } : p));
    const removeSkinPurchase = (id) => setSkinPurchases(skinPurchases.filter((p) => p.id !== id));
    const successionSub = (step) => {
      if (step.options.length <= 1) return step.options[0] || "";
      return `Now: ${step.options[0]}  \u2192  next: ${step.options.slice(1).join(" \u27A4 ")}`;
    };
    const [showEditor, setShowEditor] = useState(false);
    const [editDay, setEditDay] = useState(dow);
    const [editPeriod, setEditPeriod] = useState("am");
    const [newProductText, setNewProductText] = useState({});
    const [newStepLabel, setNewStepLabel] = useState("");
    const updateStep = (dayKey, period, stepId, patch) => {
      setSkinPlan({
        ...skinPlan,
        [dayKey]: {
          ...skinPlan[dayKey],
          [period]: skinPlan[dayKey][period].map((s) => s.id === stepId ? { ...s, ...patch } : s)
        }
      });
    };
    const addProduct = (dayKey, period, stepId) => {
      const text = (newProductText[stepId] || "").trim();
      if (!text) return;
      const step = skinPlan[dayKey][period].find((s) => s.id === stepId);
      updateStep(dayKey, period, stepId, { options: [...step.options, text] });
      setNewProductText({ ...newProductText, [stepId]: "" });
    };
    const removeProduct = (dayKey, period, stepId, idx) => {
      const step = skinPlan[dayKey][period].find((s) => s.id === stepId);
      updateStep(dayKey, period, stepId, { options: step.options.filter((_, i) => i !== idx) });
    };
    const moveProduct = (dayKey, period, stepId, idx, direction) => {
      const step = skinPlan[dayKey][period].find((s) => s.id === stepId);
      const swapIdx = idx + direction;
      if (swapIdx < 0 || swapIdx >= step.options.length) return;
      const next = [...step.options];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      updateStep(dayKey, period, stepId, { options: next });
    };
    const removeStep = (dayKey, period, stepId) => {
      setSkinPlan({
        ...skinPlan,
        [dayKey]: { ...skinPlan[dayKey], [period]: skinPlan[dayKey][period].filter((s) => s.id !== stepId) }
      });
    };
    const moveStep = (dayKey, period, stepId, direction) => {
      const list = skinPlan[dayKey][period];
      const idx = list.findIndex((s) => s.id === stepId);
      const swapIdx = idx + direction;
      if (idx === -1 || swapIdx < 0 || swapIdx >= list.length) return;
      const next = [...list];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      setSkinPlan({ ...skinPlan, [dayKey]: { ...skinPlan[dayKey], [period]: next } });
    };
    const addStep = (dayKey, period) => {
      const label = newStepLabel.trim();
      if (!label) return;
      const id = "step-" + Date.now();
      setSkinPlan({
        ...skinPlan,
        [dayKey]: { ...skinPlan[dayKey], [period]: [...skinPlan[dayKey][period], { id, label, options: [] }] }
      });
      setNewStepLabel("");
    };
    const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
    if (holidayOn(today)) {
      return /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Skin"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, "Skin care is paused for your holiday until ", fmtDate(HOLIDAY.to), ". The routine and ZIIP rotation pick up again then, and nothing is owed from while you were away."));
    }
    return /* @__PURE__ */ React.createElement("div", null, retreat && /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.gold, background: COLORS.claySoft } }, /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, "Post-sun recovery week"), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 13.5, color: COLORS.ink } }, retreat.skinNote), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 4, fontSize: 12.5, color: COLORS.clay } }, "No at-home actives (retinol/exfoliants/Vit C) this week \u2014 hydrating serum + moisturiser AM and PM is enough. Normal weekly rotation resumes after.")), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: `Day ${ziipDayIdx + 1} of ${ziipPlanLength}` }, "ZIIP Halo \u2014 ", ziipPlanName), today < ZIIP_ROTATION_START ? /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "Plan start date: "), /* @__PURE__ */ React.createElement(Input, { type: "date", value: ziipSettings.startDate, onChange: (e) => setZiipSettings({ ...ziipSettings, startDate: e.target.value }), style: { marginLeft: 4 } })) : /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8, fontSize: 12.5, color: COLORS.inkSoft } }, today >= ZIIP_FIVE_START ? `Started ${fmtDate(ZIIP_FIVE_START)} and repeats every ${ZIIP_FIVE.length} days.` : `Started ${fmtDate(ZIIP_ROTATION_START)} and repeats every ${ZIIP_ROTATION.length} days.`), (() => {
      const pz = ziipSettings.pause;
      const pausedNow = ziipPausedOn(today, ziipSettings);
      const pauseScheduled = !!(pz && pz.from && pz.from > today);
      return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 10, padding: 10, borderRadius: 10, border: `1px solid ${pausedNow ? COLORS.gold : COLORS.line}`, background: pausedNow ? COLORS.claySoft : "transparent" } }, pz && pz.from && (pausedNow || pauseScheduled) ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, marginBottom: 6 } }, pausedNow ? "ZIIP is paused" : "ZIIP pause starts", " from ", fmtDate(pz.from), pz.to ? `, resuming ${fmtDate(pz.to)}` : " until you resume it", ". The rotation holds its place and carries on from the same day."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "Paused from"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: pz.from, onChange: (e) => e.target.value && setZiipSettings({ ...ziipSettings, pause: { ...pz, from: e.target.value } }), style: { width: 150 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "Resume on"), /* @__PURE__ */ React.createElement(Input, { type: "date", min: addDaysISO(today, 1), value: resumeDraft, onChange: (e) => setResumeDraft(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement(Btn, { disabled: !resumeDraft || resumeDraft <= pz.from, onClick: () => {
        setZiipSettings({ ...ziipSettings, pause: { ...pz, to: resumeDraft } });
        setResumeDraft("");
      } }, "Set resume date"), pz.to && /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => setZiipSettings({ ...ziipSettings, pause: { ...pz, to: "" } }) }, "Clear resume date")), /* @__PURE__ */ React.createElement(Btn, { onClick: () => {
        const { pause, ...rest } = ziipSettings;
        setZiipSettings(pausedNow ? { ...rest, pause: { from: pz.from, to: today } } : rest);
      } }, pausedNow ? "Resume ZIIP today" : "Cancel pause")) : /* @__PURE__ */ React.createElement(Btn, { onClick: () => setZiipSettings({ ...ziipSettings, pause: { from: today, to: "" } }) }, "Pause ZIIP from today"));
    })(), !ziipToday ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "30-day plan complete \u2014 update the start date to begin a new cycle.") : ziipToday.rest ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.inkSoft } }, ziipToday.paused ? "Paused \u2014 no treatments." : "Rest day \u2014 no treatments.") : ziipToday.t.map(([name, mins]) => /* @__PURE__ */ React.createElement(
      Check,
      {
        key: name,
        checked: !!(ziipDone[today] || {})[name],
        onChange: () => toggleZiip(name),
        label: name,
        sub: `${mins} min`
      }
    )), skinExtras.map((x) => /* @__PURE__ */ React.createElement("div", { key: x.name, style: { marginTop: 10, paddingTop: 10, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement(Check, { checked: !!(ziipDone[today] || {})[x.name], onChange: () => toggleZiip(x.name), label: x.name, sub: x.note }))), isNonZiipDay && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 10, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement(Check, { checked: ledMaskDoneToday, onChange: toggleLedMask, label: "LED mask" }))), isGritNight(today) && !retreat && /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.clay } }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Every second Saturday" }, "Skin gritting ", /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, "today")), SKIN_GRIT_STEPS.map((st, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 13.5, color: COLORS.ink, padding: "4px 0", borderBottom: i < SKIN_GRIT_STEPS.length - 1 ? `1px solid ${COLORS.line}` : "none" } }, st))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Skin care purchases"), skinPurchases.filter((p) => !p.done).length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, marginBottom: 8 } }, "Nothing on the list right now.") : skinPurchases.filter((p) => !p.done).map((p) => /* @__PURE__ */ React.createElement("div", { key: p.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: p.done, onChange: () => toggleSkinPurchase(p.id), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, color: COLORS.ink } }, p.text), /* @__PURE__ */ React.createElement("button", { onClick: () => removeSkinPurchase(p.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 10 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "e.g. Replace SK-II First Essence", value: newPurchaseText, onChange: (e) => setNewPurchaseText(e.target.value), onKeyDown: (e) => {
      if (e.key === "Enter") addSkinPurchase();
    }, style: { flex: 1 } }), /* @__PURE__ */ React.createElement(Btn, { onClick: addSkinPurchase }, "Add")), skinPurchases.some((p) => p.done) && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, paddingTop: 8, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Bought"), skinPurchases.filter((p) => p.done).map((p) => /* @__PURE__ */ React.createElement("div", { key: p.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "4px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: p.done, onChange: () => toggleSkinPurchase(p.id), style: { accentColor: COLORS.clay, width: 16, height: 16, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, color: COLORS.inkSoft, textDecoration: "line-through" } }, p.text), /* @__PURE__ */ React.createElement("button", { onClick: () => removeSkinPurchase(p.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: schedule.label }, "AM Routine"), retreat ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "Recovery week: cleanse \xB7 hydrating serum \xB7 moisturiser \xB7 eye cream. No Vit C / actives.") : schedule.am.map((step) => /* @__PURE__ */ React.createElement(
      Check,
      {
        key: step.id,
        checked: !!(amDone[today] || {})[step.id],
        onChange: () => toggleAm(step.id),
        label: step.label,
        sub: successionSub(step)
      }
    ))), /* @__PURE__ */ React.createElement(Card, { style: isExfoliationNight && !retreat ? { borderColor: COLORS.clay } : {} }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: schedule.label }, "PM Routine ", isExfoliationNight && !retreat && /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, isDermNight ? "Dermaplaning night" : "Exfoliation night")), retreat ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "Recovery week: cleanse \xB7 hydrating serum \xB7 barrier balm if needed \xB7 moisturiser \xB7 eye cream. No retinoid/exfoliant/Vit C.") : schedule.pm.filter((step) => !(isDermNight && step.id === "exfoliant")).map((step) => /* @__PURE__ */ React.createElement(
      Check,
      {
        key: step.id,
        checked: !!(pmDone[today] || {})[step.id],
        onChange: () => togglePm(step.id),
        label: step.label,
        sub: successionSub(step)
      }
    ))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Edit any day's routine directly \u2014 add or remove a product, or reorder a succession list \u2014 no rebuild needed. The top product in each list is the one currently in use; once it runs out, remove it (or drag the next one up) to move on." }, "Edit full routine"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => setShowEditor(!showEditor) }, showEditor ? "Hide editor" : "Open editor"), showEditor && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Select, { value: editDay, onChange: (e) => setEditDay(parseInt(e.target.value, 10)) }, DAY_ORDER.map((k) => /* @__PURE__ */ React.createElement("option", { key: k, value: k }, WEEKDAY_NAMES[k]))), /* @__PURE__ */ React.createElement(Select, { value: editPeriod, onChange: (e) => setEditPeriod(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "am" }, "AM"), /* @__PURE__ */ React.createElement("option", { value: "pm" }, "PM"))), /* @__PURE__ */ React.createElement(
      Input,
      {
        value: skinPlan[editDay].label,
        onChange: (e) => setSkinPlan({ ...skinPlan, [editDay]: { ...skinPlan[editDay], label: e.target.value } }),
        style: { width: "100%", marginBottom: 14, fontWeight: 700 }
      }
    ), skinPlan[editDay][editPeriod].map((step, stepIdx) => /* @__PURE__ */ React.createElement("div", { key: step.id, style: { marginBottom: 14, paddingBottom: 12, borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveStep(editDay, editPeriod, step.id, -1), disabled: stepIdx === 0, title: "Move step up", style: { background: "none", border: "none", color: stepIdx === 0 ? COLORS.line : COLORS.inkSoft, cursor: stepIdx === 0 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveStep(editDay, editPeriod, step.id, 1), disabled: stepIdx === skinPlan[editDay][editPeriod].length - 1, title: "Move step down", style: { background: "none", border: "none", color: stepIdx === skinPlan[editDay][editPeriod].length - 1 ? COLORS.line : COLORS.inkSoft, cursor: stepIdx === skinPlan[editDay][editPeriod].length - 1 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25BC")), /* @__PURE__ */ React.createElement(
      Input,
      {
        value: step.label,
        onChange: (e) => updateStep(editDay, editPeriod, step.id, { label: e.target.value }),
        style: { flex: 1, fontWeight: 600, fontSize: 13.5 }
      }
    ), /* @__PURE__ */ React.createElement("button", { onClick: () => removeStep(editDay, editPeriod, step.id), title: "Remove this whole step", style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "remove step")), step.options.map((opt, idx) => /* @__PURE__ */ React.createElement("div", { key: idx, style: { display: "flex", alignItems: "center", gap: 6, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveProduct(editDay, editPeriod, step.id, idx, -1), disabled: idx === 0, style: { background: "none", border: "none", color: idx === 0 ? COLORS.line : COLORS.inkSoft, cursor: idx === 0 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveProduct(editDay, editPeriod, step.id, idx, 1), disabled: idx === step.options.length - 1, style: { background: "none", border: "none", color: idx === step.options.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: idx === step.options.length - 1 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: COLORS.ink, flex: 1 } }, idx === 0 ? /* @__PURE__ */ React.createElement("b", null, opt) : opt, idx === 0 && step.options.length > 1 && /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.green, fontSize: 10.5, marginLeft: 6, fontWeight: 700 } }, "CURRENT")), /* @__PURE__ */ React.createElement("button", { onClick: () => removeProduct(editDay, editPeriod, step.id, idx), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: "Add a product to this step",
        value: newProductText[step.id] || "",
        onChange: (e) => setNewProductText({ ...newProductText, [step.id]: e.target.value }),
        onKeyDown: (e) => {
          if (e.key === "Enter") addProduct(editDay, editPeriod, step.id);
        },
        style: { flex: 1, fontSize: 12.5 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => addProduct(editDay, editPeriod, step.id) }, "Add")))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 8 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: "Add a new step (e.g. 'Toner')",
        value: newStepLabel,
        onChange: (e) => setNewStepLabel(e.target.value),
        onKeyDown: (e) => {
          if (e.key === "Enter") addStep(editDay, editPeriod);
        },
        style: { flex: 1 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { onClick: () => addStep(editDay, editPeriod) }, "Add step")))));
  }
  function ingredientKey(name, unit) {
    return `${name.trim().toLowerCase()}||${(unit || "").trim().toLowerCase()}`;
  }
  function normalizeIngredientName(name) {
    let n = (name || "").trim();
    n = n.replace(/\([^)]*\)/g, "").trim();
    n = n.split(",")[0].trim();
    const trailingQtyPattern = /\s+(\d+\.?\d*\/?\d*\s*)?(g|kg|ml|l|tsp|tbsp|cups?|cloves?|oz|lbs?)\.?\s*$/i;
    n = n.replace(trailingQtyPattern, "").trim();
    n = n.replace(trailingQtyPattern, "").trim();
    n = n.replace(/\s{2,}/g, " ").trim();
    return n || name;
  }
  var SHOPPING_CATEGORIES = [
    {
      name: "Tinned & Canned",
      keywords: ["tinned", "canned", "tin of", "can of"]
    },
    {
      name: "Frozen",
      keywords: ["frozen"]
    },
    {
      name: "Beverages",
      keywords: ["juice", "coffee", "tea bag", "wine", "soda water", "kombucha", "sparkling water", "cordial", "hydrolyte"]
    },
    {
      name: "Bakery",
      keywords: ["bread", "tortilla", "wrap", "bun", "bread roll", "bagel", "pita", "baguette", "croissant"]
    },
    {
      name: "Condiments & Sauces",
      keywords: ["sauce", "mustard", "mayo", "ketchup", "dressing", "paste", "salsa", "chutney", "relish", "marinade"]
    },
    {
      // Checked before Dairy and Fresh Produce so a modified/dried form of an
      // otherwise-fresh or dairy word (coconut milk vs milk, garlic powder vs
      // garlic) matches its more specific phrase here first.
      name: "Pantry & Dry Goods",
      keywords: ["garlic powder", "onion powder", "ginger powder", "dried basil", "dried oregano", "dried herb", "coconut milk", "coconut cream", "rice", "pasta", "flour", "sugar", "oats", "quinoa", "lentil", "chickpea", "stock", "broth", "olive oil", "sesame oil", "vegetable oil", "cooking oil", "vinegar", "spice", "cumin", "paprika", "cinnamon", "salt", "black pepper", "honey", "almond", "cashew", "peanut", "walnut", "arborio", "noodle", "cereal", "muesli", "breadcrumb", "tahini", "maple syrup", "vanilla", "baking powder", "bicarb", "yeast", "black bean", "kidney bean", "cannellini"]
    },
    {
      name: "Dairy & Eggs",
      keywords: ["milk", "cheese", "yoghurt", "yogurt", "butter", "cream", "egg", "parmesan", "mozzarella", "feta", "ricotta", "cheddar", "haloumi", "halloumi", "kefir", "custard"]
    },
    {
      name: "Meat, Poultry & Seafood",
      keywords: ["chicken", "beef", "pork", "lamb", "turkey", "bacon", "sausage", "mince", "steak", "salmon", "tuna", "fish", "prawn", "shrimp", "octopus", "squid", "duck", "veal", "ham", "mussel", "oyster", "crab", "lobster", "trout", "cod", "snapper", "venison"]
    },
    {
      name: "Fresh Produce",
      keywords: ["tomato", "onion", "garlic", "carrot", "potato", "broccolini", "broccoli", "spinach", "lettuce", "cucumber", "zucchini", "capsicum", "bell pepper", "avocado", "apple", "banana", "lemon", "lime", "orange", "ginger", "mushroom", "celery", "kale", "cabbage", "pumpkin", "corn", "asparagus", "basil", "coriander", "cilantro", "parsley", "mint leaves", "fresh chilli", "chive", "shallot", "leek", "beetroot", "radish", "cauliflower", "green bean", "snow pea", "sugar snap", "bean sprout", "fresh herb", "salad", "berry", "grape", "pear", "peach", "mango", "watermelon", "pineapple", "kiwi fruit", "edamame"]
    }
  ];
  function categorizeIngredient(name) {
    const lower = (name || "").toLowerCase();
    for (const cat of SHOPPING_CATEGORIES) {
      if (cat.keywords.some((kw) => lower.includes(kw))) return cat.name;
    }
    return "Other";
  }
  var SHOPPING_CATEGORY_DISPLAY_ORDER = ["Fresh Produce", "Meat, Poultry & Seafood", "Dairy & Eggs", "Bakery", "Pantry & Dry Goods", "Tinned & Canned", "Frozen", "Condiments & Sauces", "Beverages", "Other"];
  var MEAL_TYPES = [
    { key: "breakfast", label: "Breakfast" },
    { key: "lunch", label: "Lunch" },
    { key: "dinner", label: "Dinner" },
    { key: "snack", label: "Snack" },
    { key: "soup", label: "Soups" },
    { key: "salad", label: "Salads" },
    { key: "bread", label: "Breads" }
  ];
  var KNOWN_SERVING_SIZES = {
    "asparagus": "134 g, 1 cup raw",
    "celery": "100 g",
    "raspberries": "62 g, 1/2 cup",
    "dates": "48 g, 2 Medjool",
    "chicken thigh, cooked, boneless/skinless (1, ~100g)": "100 g",
    "lentils and ancient grains nourish bowl": "110 g",
    "kefir - plain": "350 ml",
    "salmon": "100 g, cooked farmed Atlantic"
  };
  var mk = (name, size, kcal, p, c, f, fib, ing) => ({
    name,
    servingSize: size,
    calories: kcal,
    protein: p,
    carbs: c,
    fat: f,
    fiber: fib,
    ingredients: ing,
    servings: 1
  });
  var ITEM_UPDATES = [
    mk("Salmon", "100 g, cooked farmed Atlantic", 206, 22.1, 0, 12.4, void 0, [{ name: "salmon, cooked, farmed Atlantic", qty: 100, unit: "g" }]),
    mk("Salmon", "100 g, cooked farmed Atlantic", 206, 22.1, 0, 12.4, void 0, [{ name: "salmon, cooked, farmed Atlantic", qty: 100, unit: "g" }]),
    mk("Avocado", "100 g", 160, 2, 8.5, 14.7, void 0, [{ name: "avocado", qty: 100, unit: "g" }]),
    mk("Blueberries", "74 g, 1/2 cup", 42, 0.5, 10.7, 0.2, void 0, [{ name: "blueberries", qty: 0.5, unit: "cup" }]),
    mk("Edamame", "78 g, 1/2 cup", 95, 8.5, 7, 3.5, void 0, [{ name: "edamame, frozen, shelled", qty: 0.5, unit: "cup" }]),
    mk("Cucumber", "100 g", 15, 0.7, 3.6, 0.1, void 0, [{ name: "cucumber", qty: 100, unit: "g" }]),
    mk("Capsicum", "100 g, red", 31, 1, 6, 0.1, void 0, [{ name: "red capsicum", qty: 100, unit: "g" }]),
    mk("Banana", "118 g, 1 medium", 105, 1.3, 27, 0.4, void 0, [{ name: "banana, medium", qty: 1, unit: "" }]),
    mk("Cherry tomatoes", "170 g, 10 tomatoes", 31, 1.5, 6.6, 0.3, void 0, [{ name: "cherry tomatoes", qty: 10, unit: "" }]),
    mk("Beef mince extra lean", "200 g raw", 260, 42.4, 1.6, 10, void 0, [{ name: "beef mince, extra lean, raw", qty: 200, unit: "g" }]),
    mk("Collagen Peptides", "13 g", 45, 11.7, 0, 0, void 0, [{ name: "collagen peptides", qty: 13, unit: "g" }]),
    mk("Vanilla whey protein isolate", "30 g", 115, 27, 0.3, 0.3, void 0, [{ name: "vanilla whey protein isolate", qty: 30, unit: "g" }])
  ];
  var ITEM_ADDS = [
    mk("Chicken thigh, raw, boneless skinless (200 g)", "200 g raw", 288, 37.2, 0, 15.8, void 0, [{ name: "chicken thigh, raw, boneless skinless", qty: 200, unit: "g" }]),
    mk("Chicken thigh, cooked, boneless skinless (200 g)", "200 g cooked", 358, 49.6, 0, 16.4, void 0, [{ name: "chicken thigh, cooked, boneless skinless", qty: 200, unit: "g" }]),
    mk("Brown rice and quinoa, Community Co (125 g)", "125 g (half pouch)", 224, 5.4, 47.4, 1.4, 2.5, [{ name: "brown rice and quinoa, Community Co Rice Now", qty: 125, unit: "g" }]),
    mk("PB2 powdered peanut butter (13 g)", "13 g", 55, 5.7, 3.5, 1.7, 1.2, [{ name: "PB2 powdered peanut butter", qty: 13, unit: "g" }]),
    mk("PB2 peanut powder with cocoa (13 g)", "13 g", 53, 4.4, 5.2, 1.3, 1.3, [{ name: "PB2 peanut powder with cocoa", qty: 13, unit: "g" }])
  ];
  var normName = (n) => (n || "").trim().toLowerCase().replace(/\s+/g, " ");
  var guessRecipeCategory = (name) => {
    const n = (name || "").toLowerCase();
    if (/\bsoup\b|\bbroth\b|\bchowder\b|\bbisque\b/.test(n)) return "soup";
    if (/\bsalad\b|\bslaw\b/.test(n)) return "salad";
    if (/\bbagels?\b|\bflatbread\b|\bbread\b|\bloaf\b|\bfocaccia\b|cinnamon roll/.test(n)) return "bread";
    return null;
  };
  function getSlotItems(dayEntry, slot) {
    if (!dayEntry) return [];
    if (dayEntry[slot + "Items"]) return dayEntry[slot + "Items"];
    const recipeId = dayEntry[slot + "RecipeId"];
    const hasText = !!dayEntry[slot];
    if (!hasText) return [];
    if (recipeId) return [{ id: "legacy-" + slot, recipeId, servings: dayEntry[slot + "Servings"] || 1 }];
    return [{ id: "legacy-" + slot, recipeId: null, customText: dayEntry[slot], servings: 1 }];
  }
  function itemAmountLabel(recipe, servings) {
    if (!recipe || recipe.type !== "item" || !recipe.servingSize) return "";
    const sv = servings === "" || servings == null || isNaN(servings) ? 1 : servings;
    const m = String(recipe.servingSize).trim().match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b(.*)$/i);
    if (m) return `${Math.round(parseFloat(m[1]) * sv * 10) / 10} ${m[2]}${m[3]}`;
    return sv === 1 ? recipe.servingSize : `${sv} x ${recipe.servingSize}`;
  }
  function mealSlotDisplayText(items, recipes) {
    return items.map((it) => {
      if (!it.recipeId) return it.customText;
      const r = recipes.find((x) => x.id === it.recipeId);
      if (!r) return void 0;
      const amt = itemAmountLabel(r, it.servings);
      return amt ? `${r.name} (${amt})` : r.name;
    }).filter(Boolean).join(", ");
  }
  function dayNutritionTotals(dayEntry, recipes) {
    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, calcium: 0 };
    let filledSlots = 0;
    let loggedSlots = 0;
    if (!dayEntry) return { totals, filledSlots, loggedSlots };
    ["breakfast", "lunch", "dinner", "snacks"].forEach((slot) => {
      const items = getSlotItems(dayEntry, slot);
      if (items.length === 0) return;
      filledSlots++;
      let slotLogged = false;
      items.forEach((it) => {
        if (!it.recipeId) return;
        const r = recipes.find((rec) => rec.id === it.recipeId);
        if (!r || r.calories == null) return;
        slotLogged = true;
        const servings = it.servings || 1;
        totals.calories += (r.calories || 0) * servings;
        totals.protein += (r.protein || 0) * servings;
        totals.carbs += (r.carbs || 0) * servings;
        totals.fat += (r.fat || 0) * servings;
        totals.fiber += (r.fiber || 0) * servings;
        totals.calcium += (r.calcium || 0) * servings;
      });
      if (slotLogged) loggedSlots++;
    });
    (dayEntry.extraLogs || []).forEach((ex) => {
      totals.calories += ex.calories || 0;
      totals.protein += ex.protein || 0;
      totals.carbs += ex.carbs || 0;
      totals.fat += ex.fat || 0;
      totals.fiber += ex.fiber || 0;
      totals.calcium += ex.calcium || 0;
    });
    return { totals, filledSlots, loggedSlots };
  }
  function MealsTab({ today, meals, setMeals, recipes, setRecipes, shoppingList, setShoppingList, nutritionTargets, setNutritionTargets, weeklyPool }) {
    const [day, setDay] = useState(today);
    const retreat = RETREAT_DATES.includes(day) ? RETREAT[day] : null;
    const entry = meals[day] || { breakfast: "", breakfastRecipeId: null, breakfastServings: 1, lunch: "", lunchRecipeId: null, lunchServings: 1, dinner: "", dinnerRecipeId: null, dinnerServings: 1, snacks: "", snacksRecipeId: null, snacksServings: 1, notes: "" };
    const update = (field, val) => {
      setMeals({ ...meals, [day]: { ...entry, [field]: val } });
    };
    const addSlotItem = (slot, item) => {
      const items = [...getSlotItems(entry, slot), { id: "item-" + Date.now(), ...item }];
      const next = { ...entry, [slot + "Items"]: items, [slot]: mealSlotDisplayText(items, recipes) };
      delete next[slot + "RecipeId"];
      delete next[slot + "Servings"];
      setMeals({ ...meals, [day]: next });
    };
    const removeSlotItem = (slot, itemId) => {
      const items = getSlotItems(entry, slot).filter((it) => it.id !== itemId);
      setMeals({ ...meals, [day]: { ...entry, [slot + "Items"]: items, [slot]: mealSlotDisplayText(items, recipes) } });
    };
    const updateSlotItemServings = (slot, itemId, servings) => {
      const items = getSlotItems(entry, slot).map((it) => it.id === itemId ? { ...it, servings } : it);
      setMeals({ ...meals, [day]: { ...entry, [slot + "Items"]: items } });
    };
    const [copyFromDate, setCopyFromDate] = useState(day);
    const [copySourceSlot, setCopySourceSlot] = useState("breakfast");
    const [copyTargetSlot, setCopyTargetSlot] = useState("breakfast");
    const [copyMessage, setCopyMessage] = useState("");
    const cloneItems = (items) => items.map((it) => ({ ...it, id: "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7) }));
    const copyMealSlot = () => {
      if (copyFromDate === day && copySourceSlot === copyTargetSlot) return;
      const sourceEntry = meals[copyFromDate];
      if (!sourceEntry) {
        setCopyMessage(`Nothing found for ${fmtDate(copyFromDate)}.`);
        return;
      }
      const items = cloneItems(getSlotItems(sourceEntry, copySourceSlot));
      setMeals({ ...meals, [day]: { ...entry, [copyTargetSlot + "Items"]: items, [copyTargetSlot]: mealSlotDisplayText(items, recipes) } });
      setCopyMessage(`Copied ${copySourceSlot} from ${fmtDate(copyFromDate)} into ${copyTargetSlot} on ${fmtDate(day)}.`);
    };
    const copyEntireDay = () => {
      if (copyFromDate === day) return;
      const sourceEntry = meals[copyFromDate];
      if (!sourceEntry) {
        setCopyMessage(`Nothing found for ${fmtDate(copyFromDate)}.`);
        return;
      }
      const next = { ...entry, notes: sourceEntry.notes || "" };
      ["breakfast", "lunch", "dinner", "snacks"].forEach((slot) => {
        const items = cloneItems(getSlotItems(sourceEntry, slot));
        next[slot + "Items"] = items;
        next[slot] = mealSlotDisplayText(items, recipes);
        delete next[slot + "RecipeId"];
        delete next[slot + "Servings"];
      });
      setMeals({ ...meals, [day]: next });
      setCopyMessage(`Copied all of ${fmtDate(copyFromDate)} into ${fmtDate(day)}.`);
    };
    const [bulkSlot, setBulkSlot] = useState("breakfast");
    const [bulkRecipeChoice, setBulkRecipeChoice] = useState("__custom__");
    const [bulkCustomText, setBulkCustomText] = useState("");
    const [bulkServings, setBulkServings] = useState(1);
    const [bulkStartDate, setBulkStartDate] = useState(today);
    const [bulkDays, setBulkDays] = useState("7");
    const [bulkMessage, setBulkMessage] = useState("");
    const applyBulkMealFill = () => {
      const n = Math.max(1, parseInt(bulkDays, 10) || 1);
      const recipe = bulkRecipeChoice !== "__custom__" ? recipes.find((r) => r.id === bulkRecipeChoice) : null;
      const text = recipe ? recipe.name : bulkCustomText.trim();
      if (!text) return;
      const item = recipe ? { id: "item-" + Date.now(), recipeId: recipe.id, servings: parseFloat(bulkServings) || 1 } : { id: "item-" + Date.now(), recipeId: null, customText: text };
      const updates = {};
      for (let i = 0; i < n; i++) {
        const d = addDaysISO(bulkStartDate, i);
        const existing = meals[d] || {};
        const next = { ...existing, [bulkSlot + "Items"]: [item], [bulkSlot]: text };
        delete next[bulkSlot + "RecipeId"];
        delete next[bulkSlot + "Servings"];
        updates[d] = next;
      }
      setMeals({ ...meals, ...updates });
      setBulkMessage(`Set for ${n} day${n === 1 ? "" : "s"}, from ${fmtDate(bulkStartDate)}.`);
    };
    const [collapsedSections, setCollapsedSections] = useState({});
    const isCollapsed = (key) => collapsedSections[key] !== false;
    const toggleSection = (key) => setCollapsedSections({ ...collapsedSections, [key]: !isCollapsed(key) });
    const [showAddRecipe, setShowAddRecipe] = useState(false);
    const [recipeSearch, setRecipeSearch] = useState("");
    const [recipeSort, setRecipeSort] = useState("name");
    const recipeCompare = (a, b) => {
      if (recipeSort !== "name") {
        const byProtein = recipeSort === "proDesc" || recipeSort === "proAsc";
        const ca = (byProtein ? a.protein : a.calories) == null ? null : Number(byProtein ? a.protein : a.calories);
        const cb = (byProtein ? b.protein : b.calories) == null ? null : Number(byProtein ? b.protein : b.calories);
        if (ca == null && cb != null) return 1;
        if (cb == null && ca != null) return -1;
        if (ca != null && cb != null && ca !== cb) return recipeSort === "calAsc" || recipeSort === "proAsc" ? ca - cb : cb - ca;
      }
      return a.name.localeCompare(b.name);
    };
    const [newRecipeType, setNewRecipeType] = useState("recipe");
    const [newMealType, setNewMealType] = useState("");
    const [newRecipeName, setNewRecipeName] = useState("");
    const [newServings, setNewServings] = useState("");
    const [newIngredients, setNewIngredients] = useState([{ name: "", qty: "", unit: "" }]);
    const [newInstructions, setNewInstructions] = useState("");
    const [newCalories, setNewCalories] = useState("");
    const [newProtein, setNewProtein] = useState("");
    const [newCarbs, setNewCarbs] = useState("");
    const [newFat, setNewFat] = useState("");
    const [newFiber, setNewFiber] = useState("");
    const [newCalcium, setNewCalcium] = useState("");
    const [newServingSize, setNewServingSize] = useState("");
    const [pasteText, setPasteText] = useState("");
    const [openRecipeId, setOpenRecipeId] = useState(null);
    const [editRecipeId, setEditRecipeId] = useState(null);
    const [editRecipeType, setEditRecipeType] = useState("recipe");
    const [editName, setEditName] = useState("");
    const [editServings, setEditServings] = useState("");
    const [editIngredients, setEditIngredients] = useState([]);
    const [editInstructions, setEditInstructions] = useState("");
    const [editCalories, setEditCalories] = useState("");
    const [editServingSize, setEditServingSize] = useState("");
    const [editProtein, setEditProtein] = useState("");
    const [editCarbs, setEditCarbs] = useState("");
    const [editFat, setEditFat] = useState("");
    const [editFiber, setEditFiber] = useState("");
    const [editCalcium, setEditCalcium] = useState("");
    const addIngredientRow = () => setNewIngredients([...newIngredients, { name: "", qty: "", unit: "" }]);
    const updateIngredientRow = (i, field, val) => {
      const next = [...newIngredients];
      next[i] = { ...next[i], [field]: val };
      setNewIngredients(next);
    };
    const removeIngredientRow = (i) => setNewIngredients(newIngredients.filter((_, idx) => idx !== i));
    const saveNewRecipe = () => {
      if (!newRecipeName) return;
      const ingredients = newIngredients.filter((ing) => ing.name).map((ing) => ({ name: ing.name, qty: parseFloat(ing.qty) || 1, unit: ing.unit }));
      const recipe = { id: "recipe-" + Date.now(), type: newRecipeType, name: newRecipeName, servings: newServings ? parseFloat(newServings) : null, ingredients, instructions: newInstructions };
      if (newRecipeType !== "item" && newMealType) recipe.mealType = newMealType;
      if (newCalories) recipe.calories = clampMacroValue("calories", parseFloat(newCalories));
      if (newProtein) recipe.protein = clampMacroValue("protein", parseFloat(newProtein));
      if (newCarbs) recipe.carbs = clampMacroValue("carbs", parseFloat(newCarbs));
      if (newFat) recipe.fat = clampMacroValue("fat", parseFloat(newFat));
      if (newFiber) recipe.fiber = clampMacroValue("fiber", parseFloat(newFiber));
      if (newCalcium) recipe.calcium = clampMacroValue("calcium", parseFloat(newCalcium));
      if (newServingSize.trim()) recipe.servingSize = newServingSize.trim();
      setRecipes([...recipes, recipe]);
      setNewRecipeType("recipe");
      setNewMealType("");
      setNewRecipeName("");
      setNewServings("");
      setNewIngredients([{ name: "", qty: "", unit: "" }]);
      setNewInstructions("");
      setNewCalories("");
      setNewProtein("");
      setNewCarbs("");
      setNewFat("");
      setNewFiber("");
      setNewCalcium("");
      setNewServingSize("");
      setShowAddRecipe(false);
    };
    const startEditRecipe = (r) => {
      setEditRecipeId(r.id);
      setEditRecipeType(r.type || "recipe");
      setEditName(r.name);
      setEditServings(r.servings != null ? String(r.servings) : "");
      setEditIngredients(r.ingredients.length ? r.ingredients.map((ing) => ({ name: ing.name, qty: String(ing.qty), unit: ing.unit || "" })) : [{ name: "", qty: "", unit: "" }]);
      setEditInstructions(r.instructions || "");
      setEditCalories(r.calories != null ? String(r.calories) : "");
      setEditProtein(r.protein != null ? String(r.protein) : "");
      setEditCarbs(r.carbs != null ? String(r.carbs) : "");
      setEditFat(r.fat != null ? String(r.fat) : "");
      setEditFiber(r.fiber != null ? String(r.fiber) : "");
      setEditCalcium(r.calcium != null ? String(r.calcium) : "");
      setEditServingSize(r.servingSize || "");
      setOpenRecipeId(r.id);
    };
    const updateEditIngredientRow = (i, field, val) => {
      const next = [...editIngredients];
      next[i] = { ...next[i], [field]: val };
      setEditIngredients(next);
    };
    const addEditIngredientRow = () => setEditIngredients([...editIngredients, { name: "", qty: "", unit: "" }]);
    const removeEditIngredientRow = (i) => setEditIngredients(editIngredients.filter((_, idx) => idx !== i));
    const saveEditRecipe = () => {
      if (!editName) return;
      const ingredients = editIngredients.filter((ing) => ing.name).map((ing) => ({ name: ing.name, qty: parseFloat(ing.qty) || 1, unit: ing.unit }));
      setRecipes(recipes.map((r) => r.id === editRecipeId ? {
        ...r,
        type: editRecipeType,
        name: editName,
        servings: editServings ? parseFloat(editServings) : null,
        ingredients,
        instructions: editInstructions,
        calories: editCalories ? clampMacroValue("calories", parseFloat(editCalories)) : void 0,
        protein: editProtein ? clampMacroValue("protein", parseFloat(editProtein)) : void 0,
        carbs: editCarbs ? clampMacroValue("carbs", parseFloat(editCarbs)) : void 0,
        fat: editFat ? clampMacroValue("fat", parseFloat(editFat)) : void 0,
        fiber: editFiber ? clampMacroValue("fiber", parseFloat(editFiber)) : void 0,
        calcium: editCalcium ? clampMacroValue("calcium", parseFloat(editCalcium)) : void 0,
        servingSize: editServingSize.trim() || void 0
      } : r));
      setEditRecipeId(null);
    };
    const cancelEditRecipe = () => setEditRecipeId(null);
    const buildRecipeFromText = (text, type, idSuffix) => {
      if (!text.trim()) return null;
      const rawLines = text.split("\n").map((l) => l.trim()).filter(Boolean);
      const name = rawLines[0] || "Untitled recipe";
      const stripBullet = (l) => l.replace(/^[•\-*▪◦]\s*/, "").trim();
      const ingredients = [];
      const instructionLines = [];
      let servingsFromText = null;
      let servingSizeFromText = "";
      const macros = {};
      let section = "ingredients";
      let sawIngredientsHeader = false;
      const macroPatterns = {
        calories: /(\d+\.?\d*)\s*kcal/i,
        protein: /(\d+\.?\d*)\s*g\s*protein/i,
        carbs: /(\d+\.?\d*)\s*g\s*carbs?/i,
        fat: /(\d+\.?\d*)\s*g\s*fat/i,
        fiber: /(\d+\.?\d*)\s*g\s*fib(?:re|er)/i,
        calcium: /~?\s*(\d+\.?\d*)\s*mg\s*calcium/i
      };
      for (let i = 1; i < rawLines.length; i++) {
        const raw = rawLines[i];
        const hadBullet = /^[•\-*▪◦]\s*/.test(raw);
        const line = stripBullet(raw);
        if (!line) continue;
        if (/^ingredients?\s*:?$/i.test(line)) {
          section = "ingredients";
          sawIngredientsHeader = true;
          continue;
        }
        if (/^(method|instructions?|directions?)\s*:?$/i.test(line)) {
          section = "instructions";
          continue;
        }
        const servesMatch = line.match(/^serves:?\s*(\d+)/i);
        if (servesMatch) {
          servingsFromText = parseInt(servesMatch[1], 10);
          continue;
        }
        const sizeMatch = line.match(/^serving size:?\s*(.+)$/i);
        if (sizeMatch) {
          servingSizeFromText = sizeMatch[1].trim();
          continue;
        }
        if (/kcal/i.test(line)) {
          Object.entries(macroPatterns).forEach(([key, re]) => {
            const m = line.match(re);
            if (m) macros[key] = parseFloat(m[1]);
          });
          continue;
        }
        if (/^\d+\.\s/.test(line)) {
          section = "instructions";
          instructionLines.push(line);
          continue;
        }
        if (section === "instructions") {
          instructionLines.push(line);
          continue;
        }
        const qtyFirst = line.match(/^(\d+\.?\d*)\s*([a-zA-Z%]*)\s+(.+)$/);
        const nameDashQty = line.match(/^(.+?)\s+[–—-]\s+(.+)$/);
        if (qtyFirst) {
          ingredients.push({ name: qtyFirst[3], qty: parseFloat(qtyFirst[1]) || 1, unit: qtyFirst[2] || "" });
        } else if (nameDashQty) {
          const ingName = nameDashQty[1];
          const qtyPart = nameDashQty[2];
          const qtyMatch = qtyPart.match(/^(\d+\.?\d*)\s*([a-zA-Z]*)/);
          if (qtyMatch && qtyMatch[1]) {
            ingredients.push({ name: ingName, qty: parseFloat(qtyMatch[1]) || 1, unit: qtyMatch[2] || "" });
          } else {
            ingredients.push({ name: ingName, qty: 1, unit: qtyPart });
          }
        } else if (hadBullet || sawIngredientsHeader) {
          ingredients.push({ name: line, qty: 1, unit: "" });
        } else {
          section = "instructions";
          instructionLines.push(line);
        }
      }
      const recipe = { id: "recipe-" + Date.now() + (idSuffix ? "-" + idSuffix : ""), type, name, ingredients, instructions: instructionLines.join(" ") };
      if (servingsFromText) recipe.servings = servingsFromText;
      if (servingSizeFromText) recipe.servingSize = servingSizeFromText;
      if (macros.calories !== void 0) recipe.calories = clampMacroValue("calories", macros.calories);
      if (macros.protein !== void 0) recipe.protein = clampMacroValue("protein", macros.protein);
      if (macros.carbs !== void 0) recipe.carbs = clampMacroValue("carbs", macros.carbs);
      if (macros.fat !== void 0) recipe.fat = clampMacroValue("fat", macros.fat);
      if (macros.fiber !== void 0) recipe.fiber = clampMacroValue("fiber", macros.fiber);
      if (macros.calcium !== void 0) recipe.calcium = clampMacroValue("calcium", macros.calcium);
      return recipe;
    };
    const parsePastedRecipe = () => {
      const recipe = buildRecipeFromText(pasteText, "recipe", 0);
      if (!recipe) return;
      setRecipes([...recipes, recipe]);
      setPasteText("");
    };
    const [itemPasteText, setItemPasteText] = useState("");
    const [itemPasteMsg, setItemPasteMsg] = useState("");
    const parsePastedItems = () => {
      const blocks = itemPasteText.split(/\n\s*\n/).filter((b) => b.trim());
      const made = blocks.map((b, i) => buildRecipeFromText(b, "item", i + 1)).filter(Boolean);
      if (made.length === 0) return;
      setRecipes([...recipes, ...made]);
      setItemPasteText("");
      setItemPasteMsg(`Added ${made.length} item${made.length === 1 ? "" : "s"}: ${made.map((m) => m.name).join("; ")}`);
    };
    const removeRecipe = (id) => setRecipes(recipes.filter((r) => r.id !== id));
    const toggleRecipeType = (id) => setRecipes(recipes.map((r) => r.id === id ? { ...r, type: r.type === "item" ? "recipe" : "item" } : r));
    const [updPreview, setUpdPreview] = useState(null);
    const previewItemUpdates = () => {
      const items = recipes.filter((r) => r.type === "item");
      const changes = [];
      ITEM_UPDATES.forEach((u) => {
        const hit = items.find((r) => normName(r.name) === normName(u.name));
        const same = hit && hit.calories === u.calories && hit.protein === u.protein && hit.servingSize === u.servingSize && JSON.stringify(hit.ingredients) === JSON.stringify(u.ingredients);
        if (hit && !same) changes.push({ id: hit.id, name: hit.name, from: `${hit.calories ?? "?"} kcal`, u });
      });
      const adds = ITEM_ADDS.filter((a) => !recipes.some((r) => normName(r.name) === normName(a.name)));
      setUpdPreview({ changes, adds });
    };
    const applyItemUpdates = () => {
      if (!updPreview) return;
      const byId = {};
      updPreview.changes.forEach((c) => {
        byId[c.id] = c.u;
      });
      const stamp = Date.now();
      const added = updPreview.adds.map((a, i) => ({ ...a, id: `recipe-${stamp}-${i + 1}`, type: "item", instructions: "", mealType: "" }));
      setRecipes([
        ...recipes.map((r) => byId[r.id] ? { ...r, ...byId[r.id], fiber: byId[r.id].fiber ?? r.fiber } : r),
        ...added
      ]);
      setUpdPreview(null);
      setItemPasteMsg(`Updated ${updPreview.changes.length} items and added ${added.length}`);
    };
    const [sizePreview, setSizePreview] = useState(null);
    const previewServingSizes = () => {
      const moves = recipes.filter((r) => r.type === "item" && !r.servingSize).map((r) => ({ id: r.id, name: r.name.trim(), size: KNOWN_SERVING_SIZES[r.name.trim().toLowerCase().replace(/\s+/g, " ")] })).filter((m) => m.size);
      setSizePreview(moves);
    };
    const applyServingSizes = () => {
      const map = {};
      (sizePreview || []).forEach((m) => {
        map[m.id] = m.size;
      });
      setRecipes(recipes.map((r) => map[r.id] ? { ...r, servingSize: map[r.id] } : r));
      setSizePreview(null);
    };
    const [sortPreview, setSortPreview] = useState(null);
    const previewAutoSort = () => {
      const moves = recipes.filter((r) => r.type !== "item").map((r) => ({ id: r.id, name: r.name, from: r.mealType || "", to: guessRecipeCategory(r.name) })).filter((m) => m.to && m.to !== m.from);
      setSortPreview(moves);
    };
    const applyAutoSort = () => {
      const map = {};
      (sortPreview || []).forEach((m) => {
        map[m.id] = m.to;
      });
      setRecipes(recipes.map((r) => map[r.id] ? { ...r, mealType: map[r.id] } : r));
      setSortPreview(null);
    };
    const setRecipeMealType = (id, mealType) => setRecipes(recipes.map((r) => r.id === id ? { ...r, mealType: mealType || void 0 } : r));
    const [planRowId, setPlanRowId] = useState(null);
    const [planDate, setPlanDate] = useState(day);
    const [planSlot, setPlanSlot] = useState("lunch");
    const [planServings, setPlanServings] = useState(1);
    const [planMsg, setPlanMsg] = useState("");
    const defaultSlotFor = (r) => r.mealType === "breakfast" ? "breakfast" : r.mealType === "dinner" ? "dinner" : r.mealType === "snack" ? "snacks" : "lunch";
    const openPlanPanel = (r) => {
      if (planRowId === r.id) {
        setPlanRowId(null);
        return;
      }
      setPlanRowId(r.id);
      setPlanDate(day);
      setPlanSlot(defaultSlotFor(r));
      setPlanServings(1);
      setPlanMsg("");
    };
    const addRecipeToPlan = (r) => {
      if (!planDate || planMsg) return;
      const base = meals[planDate] || { breakfast: "", breakfastRecipeId: null, breakfastServings: 1, lunch: "", lunchRecipeId: null, lunchServings: 1, dinner: "", dinnerRecipeId: null, dinnerServings: 1, snacks: "", snacksRecipeId: null, snacksServings: 1, notes: "" };
      const items = [...getSlotItems(base, planSlot), { id: "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), recipeId: r.id, servings: planServings > 0 ? planServings : 1 }];
      const next = { ...base, [planSlot + "Items"]: items, [planSlot]: mealSlotDisplayText(items, recipes) };
      delete next[planSlot + "RecipeId"];
      delete next[planSlot + "Servings"];
      setMeals({ ...meals, [planDate]: next });
      const slotLabel = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snacks: "Snacks" }[planSlot];
      setPlanMsg(`Added to ${slotLabel} on ${fmtDate(planDate)}.`);
    };
    const renderRecipeRow = (r) => {
      const open = openRecipeId === r.id;
      const editing = editRecipeId === r.id;
      return /* @__PURE__ */ React.createElement("div", { key: r.id, style: { padding: "8px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setOpenRecipeId(open ? null : r.id), style: { background: "none", border: "none", color: COLORS.ink, fontWeight: 600, fontSize: 14, cursor: "pointer", padding: 0, textAlign: "left" } }, r.name, r.type === "item" ? r.servingSize ? /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.clay, fontWeight: 700, fontSize: 14 } }, " \xB7 ", r.servingSize) : /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontWeight: 400, fontSize: 12, fontStyle: "italic" } }, " \xB7 serving size not set") : /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontWeight: 400, fontSize: 12 } }, " (", r.ingredients.length, " ingredients", r.servings ? `, makes ${r.servings} serving${r.servings === 1 ? "" : "s"}` : "", ")"), r.calories != null && /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.clay, fontWeight: 600, fontSize: 11.5, marginTop: 2 } }, r.calories, " kcal", r.protein != null ? ` \xB7 ${r.protein}g protein` : "", r.carbs != null ? ` \xB7 ${r.carbs}g carbs` : "", r.fat != null ? ` \xB7 ${r.fat}g fat` : "", r.fiber != null ? ` \xB7 ${r.fiber}g fibre` : "", r.calcium != null ? ` \xB7 ${r.calcium}mg calcium` : "", " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, fontWeight: 400 } }, "per serving"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, !editing && r.type !== "item" && /* @__PURE__ */ React.createElement(Select, { value: r.mealType || "", onChange: (e) => setRecipeMealType(r.id, e.target.value), style: { fontSize: 11.5, padding: "3px 6px" } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Unsorted"), MEAL_TYPES.map((m) => /* @__PURE__ */ React.createElement("option", { key: m.key, value: m.key }, m.label))), !editing && /* @__PURE__ */ React.createElement("button", { onClick: () => toggleRecipeType(r.id), style: { background: "none", border: "none", color: COLORS.slate, cursor: "pointer", fontSize: 11.5 } }, r.type === "item" ? "\u2192 Recipes" : "\u2192 Items"), !editing && /* @__PURE__ */ React.createElement("button", { onClick: () => openPlanPanel(r), style: { background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 12, fontWeight: 600 } }, planRowId === r.id ? "Close" : "+ Plan"), /* @__PURE__ */ React.createElement("button", { onClick: () => editing ? cancelEditRecipe() : startEditRecipe(r), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, editing ? "cancel" : "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeRecipe(r.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), planRowId === r.id && !editing && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, padding: 10, background: COLORS.greenSoft, borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: planDate, onChange: (e) => {
        setPlanDate(e.target.value);
        setPlanMsg("");
      } }), /* @__PURE__ */ React.createElement(Select, { value: planSlot, onChange: (e) => {
        setPlanSlot(e.target.value);
        setPlanMsg("");
      } }, /* @__PURE__ */ React.createElement("option", { value: "breakfast" }, "Breakfast"), /* @__PURE__ */ React.createElement("option", { value: "lunch" }, "Lunch"), /* @__PURE__ */ React.createElement("option", { value: "dinner" }, "Dinner"), /* @__PURE__ */ React.createElement("option", { value: "snacks" }, "Snacks")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "\xD7"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "0.1", step: "0.5", value: planServings, onChange: (e) => {
        setPlanServings(parseFloat(e.target.value) || 1);
        setPlanMsg("");
      }, style: { width: 55 } }), /* @__PURE__ */ React.createElement(Btn, { onClick: () => addRecipeToPlan(r) }, "Add to plan")), planMsg ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.green, fontWeight: 600 } }, "\u2713 ", planMsg, " Change the date, meal or servings to add it again.") : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Adds to that day's plan alongside anything already in the slot. Starts on the day currently open in Plan a day.")), open && editing && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, padding: 10, background: COLORS.greenSoft, borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8 } }, /* @__PURE__ */ React.createElement(Select, { value: editRecipeType, onChange: (e) => setEditRecipeType(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "recipe" }, "Recipe"), /* @__PURE__ */ React.createElement("option", { value: "item" }, "Individual item")), /* @__PURE__ */ React.createElement(Input, { placeholder: "Recipe name", value: editName, onChange: (e) => setEditName(e.target.value), style: { flex: 1 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "Servings", value: editServings, onChange: (e) => setEditServings(e.target.value), style: { width: 90 } })), editIngredients.map((ing, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 6, marginBottom: 6 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "qty", value: ing.qty, onChange: (e) => updateEditIngredientRow(i, "qty", e.target.value), style: { width: 55 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "unit", value: ing.unit, onChange: (e) => updateEditIngredientRow(i, "unit", e.target.value), style: { width: 65 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "ingredient", value: ing.name, onChange: (e) => updateEditIngredientRow(i, "name", e.target.value), style: { flex: 1 } }), /* @__PURE__ */ React.createElement("button", { onClick: () => removeEditIngredientRow(i), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), /* @__PURE__ */ React.createElement("button", { onClick: addEditIngredientRow, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 8 } }, "+ add ingredient"), /* @__PURE__ */ React.createElement(Input, { placeholder: "Instructions (optional)", value: editInstructions, onChange: (e) => setEditInstructions(e.target.value), style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Nutrition per serving (optional)"), /* @__PURE__ */ React.createElement(Input, { placeholder: "Serving size, e.g. 100 g (optional)", value: editServingSize, onChange: (e) => setEditServingSize(e.target.value), style: { width: "100%", marginBottom: 6 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "kcal", value: editCalories, onChange: (e) => setEditCalories(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "protein g", value: editProtein, onChange: (e) => setEditProtein(e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "carbs g", value: editCarbs, onChange: (e) => setEditCarbs(e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fat g", value: editFat, onChange: (e) => setEditFat(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fibre g", value: editFiber, onChange: (e) => setEditFiber(e.target.value), style: { width: 75 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "calcium mg", value: editCalcium, onChange: (e) => setEditCalcium(e.target.value), style: { width: 85 } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(Btn, { onClick: saveEditRecipe }, "Save changes"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: cancelEditRecipe }, "Cancel"))), open && !editing && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, paddingLeft: 8, borderLeft: `2px solid ${COLORS.line}` } }, r.ingredients.map((ing, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 12.5, color: COLORS.ink } }, ing.qty, " ", ing.unit, " ", ing.name)), r.instructions && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft, marginTop: 6 } }, r.instructions), r.calories == null && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 6, fontStyle: "italic" } }, "No nutrition info yet \u2014 add it via edit.")));
    };
    const { totals: dayTotals, filledSlots: dayFilledSlots, loggedSlots: dayLoggedSlots } = dayNutritionTotals(entry, recipes);
    const setTarget = (field, val) => {
      if (val === "") {
        setNutritionTargets({ ...nutritionTargets, [field]: null });
        return;
      }
      const num = parseFloat(val);
      if (isNaN(num)) return;
      const cap = NUTRITION_TARGET_MAX[field] || 1e4;
      setNutritionTargets({ ...nutritionTargets, [field]: Math.min(num, cap) });
    };
    const DEFAULT_SPLIT = { breakfast: 30, lunch: 30, dinner: 40, snacks: 0 };
    const mealSplit = { ...DEFAULT_SPLIT, ...nutritionTargets.split || {} };
    const setSplit = (slot, val) => {
      const num = val === "" ? 0 : Math.max(0, Math.min(100, parseFloat(val) || 0));
      setNutritionTargets({ ...nutritionTargets, split: { ...mealSplit, [slot]: num } });
    };
    const splitSum = ["breakfast", "lunch", "dinner", "snacks"].reduce((a, k) => a + (mealSplit[k] || 0), 0);
    const slotNutrition = (slot) => {
      let kcal = 0, pro = 0;
      getSlotItems(entry, slot).forEach((it) => {
        const r = it.recipeId ? recipes.find((x) => x.id === it.recipeId) : null;
        if (!r) return;
        const sv = it.servings === "" || it.servings == null ? 1 : it.servings;
        kcal += (r.calories || 0) * sv;
        pro += (r.protein || 0) * sv;
      });
      return { kcal: Math.round(kcal), pro: Math.round(pro * 10) / 10 };
    };
    const recFor = (slot, key) => nutritionTargets[key] != null ? Math.round(nutritionTargets[key] * (mealSplit[slot] || 0) / 100) : null;
    const [quickLogLabel, setQuickLogLabel] = useState("");
    const [quickLogCalories, setQuickLogCalories] = useState("");
    const [quickLogProtein, setQuickLogProtein] = useState("");
    const [quickLogCarbs, setQuickLogCarbs] = useState("");
    const [quickLogFat, setQuickLogFat] = useState("");
    const [quickLogFiber, setQuickLogFiber] = useState("");
    const [quickLogCalcium, setQuickLogCalcium] = useState("");
    const addQuickLog = () => {
      if (!quickLogLabel.trim() || !quickLogCalories) return;
      const item = {
        id: "ql-" + Date.now(),
        label: quickLogLabel.trim(),
        calories: clampMacroValue("calories", parseFloat(quickLogCalories) || 0),
        protein: clampMacroValue("protein", parseFloat(quickLogProtein) || 0),
        carbs: clampMacroValue("carbs", parseFloat(quickLogCarbs) || 0),
        fat: clampMacroValue("fat", parseFloat(quickLogFat) || 0),
        fiber: clampMacroValue("fiber", parseFloat(quickLogFiber) || 0),
        calcium: clampMacroValue("calcium", parseFloat(quickLogCalcium) || 0)
      };
      setMeals({ ...meals, [day]: { ...entry, extraLogs: [...entry.extraLogs || [], item] } });
      const alreadyExists = recipes.some((r) => r.type === "item" && r.name.trim().toLowerCase() === item.label.toLowerCase());
      if (!alreadyExists) {
        setRecipes([...recipes, {
          id: "recipe-" + Date.now(),
          type: "item",
          name: item.label,
          servings: null,
          ingredients: [],
          instructions: "",
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          fiber: item.fiber,
          calcium: item.calcium
        }]);
      }
      setQuickLogLabel("");
      setQuickLogCalories("");
      setQuickLogProtein("");
      setQuickLogCarbs("");
      setQuickLogFat("");
      setQuickLogFiber("");
      setQuickLogCalcium("");
    };
    const removeQuickLog = (id) => {
      setMeals({ ...meals, [day]: { ...entry, extraLogs: (entry.extraLogs || []).filter((ex) => ex.id !== id) } });
    };
    const [nutTrendRange, setNutTrendRange] = useState("30");
    const [nutTrendCustomStart, setNutTrendCustomStart] = useState("");
    const [nutTrendCustomEnd, setNutTrendCustomEnd] = useState("");
    const nutTrendStartDate = (() => {
      if (nutTrendRange === "all") return null;
      if (nutTrendRange === "custom") return nutTrendCustomStart || null;
      return addDaysISO(todayISO(), -parseInt(nutTrendRange, 10));
    })();
    const nutTrendEndDate = nutTrendRange === "custom" ? nutTrendCustomEnd || todayISO() : todayISO();
    const nutTrendData = Object.keys(meals).filter((d) => (!nutTrendStartDate || d >= nutTrendStartDate) && d <= nutTrendEndDate).sort().map((d) => {
      const { totals, loggedSlots } = dayNutritionTotals(meals[d], recipes);
      if (loggedSlots === 0) return null;
      const rounded = {};
      Object.keys(totals).forEach((k) => {
        rounded[k] = Math.round(totals[k] * 10) / 10;
      });
      return { date: d.slice(5), ...rounded };
    }).filter(Boolean);
    const MACRO_PICKER_FIELDS = [
      { key: "protein", label: "Protein", unit: "g" },
      { key: "carbs", label: "Carbs", unit: "g" },
      { key: "fat", label: "Fat", unit: "g" },
      { key: "fiber", label: "Fibre", unit: "g" },
      { key: "calcium", label: "Calcium", unit: "mg" }
    ];
    const [selectedMacro, setSelectedMacro] = useState("protein");
    const selectedMacroField = MACRO_PICKER_FIELDS.find((f) => f.key === selectedMacro);
    const [rangeStart, setRangeStart] = useState(today);
    const [rangeDays, setRangeDays] = useState(7);
    const [includeGroceryTodos, setIncludeGroceryTodos] = useState(true);
    const groceryPoolItems = (weeklyPool || []).filter((p) => categoryOf(p) === "food" && (p.text || "").trim());
    const generateShoppingList = () => {
      const dates = Array.from({ length: Math.max(1, parseInt(rangeDays) || 1) }, (_, i) => addDaysISO(rangeStart, i));
      const aggregated = {};
      const unmatched = [];
      dates.forEach((d) => {
        const dayRetreat = RETREAT_DATES.includes(d) ? RETREAT[d] : null;
        const dayEntry = meals[d];
        ["breakfast", "lunch", "dinner", "snacks"].forEach((slot) => {
          const items2 = dayEntry ? getSlotItems(dayEntry, slot) : [];
          const unmatchedForSlot = [];
          if (items2.length > 0) {
            items2.forEach((it) => {
              const r = it.recipeId ? recipes.find((rec) => rec.id === it.recipeId) : null;
              const servings = it.servings || 1;
              if (r && r.ingredients && r.ingredients.length > 0) {
                const recipeYield = r.servings || 1;
                const scale = servings / recipeYield;
                r.ingredients.forEach((ing) => {
                  const cleanName = normalizeIngredientName(ing.name);
                  const key = ingredientKey(cleanName, ing.unit);
                  if (!aggregated[key]) aggregated[key] = { name: cleanName, unit: ing.unit, qty: 0 };
                  aggregated[key].qty += ing.qty * scale;
                });
              } else if (r && r.type === "item") {
                const key = ingredientKey(r.name, "");
                if (!aggregated[key]) aggregated[key] = { name: r.name, unit: "", qty: 0 };
                aggregated[key].qty += servings;
              } else {
                unmatchedForSlot.push(r ? r.name : it.customText);
              }
            });
          } else if (dayRetreat) {
            const text = slot !== "breakfast" ? dayRetreat[slot] : RETREAT_CONSTANTS.breakfast;
            if (text) unmatchedForSlot.push(text);
          }
          if (unmatchedForSlot.length > 0) unmatched.push(`${fmtDate(d)} ${slot}: ${unmatchedForSlot.join(", ")}`);
        });
      });
      const mealItems = Object.values(aggregated).map((i) => ({ name: i.name, qty: Math.round(i.qty * 100) / 100, unit: i.unit }));
      const todoItems = [];
      if (includeGroceryTodos) {
        const seen = new Set(mealItems.map((m) => m.name.trim().toLowerCase()));
        groceryPoolItems.forEach((p) => {
          const text = p.text.trim();
          const key = text.toLowerCase();
          if (seen.has(key)) return;
          seen.add(key);
          todoItems.push({ name: text, qty: "", unit: "" });
        });
      }
      const items = [...mealItems, ...todoItems].sort((a, b) => a.name.localeCompare(b.name)).map((i, idx) => ({ id: "sl-" + idx, name: i.name, qty: i.qty, unit: i.unit, done: false, category: categorizeIngredient(i.name) }));
      setShoppingList({ generatedAt: todayISO(), range: `${fmtDate(rangeStart)} \u2013 ${fmtDate(addDaysISO(rangeStart, dates.length - 1))}`, items, unmatched });
    };
    const toggleShoppingItem = (id) => {
      setShoppingList({ ...shoppingList, items: shoppingList.items.map((i) => i.id === id ? { ...i, done: !i.done } : i) });
    };
    const printShoppingList = () => {
      if (!shoppingList) return;
      const checked = shoppingList.items.filter((i) => i.done);
      if (checked.length === 0) {
        alert("Tick the items you want on this trip first, then print.");
        return;
      }
      const byCategory = {};
      checked.forEach((i) => {
        const cat = i.category || "Other";
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(i);
      });
      const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      let html = `<html><head><title>Shopping List \u2014 ${esc(shoppingList.range)}</title><style>
      body { font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 28px; color: #2B2A28; max-width: 480px; margin: 0 auto; }
      h1 { font-size: 20px; margin: 0 0 2px; }
      .range { font-size: 13px; color: #6B6459; margin-bottom: 18px; }
      h2 { font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.5px; color: #A63A50; margin: 18px 0 6px; border-bottom: 1px solid #E7E0D2; padding-bottom: 4px; }
      .item { font-size: 14px; padding: 4px 0; display: flex; align-items: baseline; gap: 9px; }
      .box { width: 12px; height: 12px; border: 1.5px solid #2B2A28; display: inline-block; flex-shrink: 0; }
      @media print { body { padding: 10px; } }
    </style></head><body>
      <h1>Shopping List</h1>
      <div class="range">${esc(shoppingList.range)}</div>`;
      SHOPPING_CATEGORY_DISPLAY_ORDER.forEach((cat) => {
        const items = byCategory[cat];
        if (!items || items.length === 0) return;
        html += `<h2>${esc(cat)}</h2>`;
        items.forEach((i) => {
          html += `<div class="item"><span class="box"></span><span>${esc([i.qty, i.unit, i.name].filter((x) => x !== "" && x != null).join(" "))}</span></div>`;
        });
      });
      html += `</body></html>`;
      const win = window.open("", "_blank");
      if (!win) {
        alert("Your browser blocked the print window \u2014 allow pop-ups for this site and try again.");
        return;
      }
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    };
    const downloadShoppingListWord = () => {
      if (!shoppingList) return;
      const checked = shoppingList.items.filter((i) => i.done);
      if (checked.length === 0) {
        alert("Tick the items you want on this trip first, then download.");
        return;
      }
      const byCategory = {};
      checked.forEach((i) => {
        const cat = i.category || "Other";
        if (!byCategory[cat]) byCategory[cat] = [];
        byCategory[cat].push(i);
      });
      const rtfEsc = (s) => String(s).replace(/\\/g, "\\\\").replace(/{/g, "\\{").replace(/}/g, "\\}");
      let body = `{\\b\\fs32 Shopping List}\\par
{\\i\\fs20 ${rtfEsc(shoppingList.range)}}\\par
\\par
`;
      SHOPPING_CATEGORY_DISPLAY_ORDER.forEach((cat) => {
        const items = byCategory[cat];
        if (!items || items.length === 0) return;
        body += `{\\b\\fs24 ${rtfEsc(cat.toUpperCase())}}\\par
`;
        items.forEach((i) => {
          body += `\\bullet\\tab ${rtfEsc([i.qty, i.unit, i.name].filter((x) => x !== "" && x != null).join(" "))}\\par
`;
        });
        body += `\\par
`;
      });
      body += `{\\b\\fs24 MY ITEMS}\\par
`;
      for (let i = 0; i < 6; i++) body += `\\bullet\\tab \\par
`;
      const rtf = `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0\\fswiss Helvetica;}}\\f0\\fs24
${body}}`;
      const blob = new Blob([rtf], { type: "application/rtf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Shopping List ${shoppingList.range.replace(/[/\\:]/g, "-")}.rtf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };
    const addForm = /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, padding: 10, background: COLORS.greenSoft, borderRadius: 8 } }, /* @__PURE__ */ React.createElement(Select, { value: newRecipeType, onChange: (e) => setNewRecipeType(e.target.value), style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("option", { value: "recipe" }, "Recipe"), /* @__PURE__ */ React.createElement("option", { value: "item" }, "Individual item")), /* @__PURE__ */ React.createElement(Input, { placeholder: newRecipeType === "item" ? "Item name" : "Recipe name", value: newRecipeName, onChange: (e) => setNewRecipeName(e.target.value), style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 8 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "Servings (optional)", value: newServings, onChange: (e) => setNewServings(e.target.value), style: { width: 140 } }), newRecipeType !== "item" && /* @__PURE__ */ React.createElement(Select, { value: newMealType, onChange: (e) => setNewMealType(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Unsorted"), MEAL_TYPES.map((m) => /* @__PURE__ */ React.createElement("option", { key: m.key, value: m.key }, m.label)))), newIngredients.map((ing, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 6, marginBottom: 6 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "qty", value: ing.qty, onChange: (e) => updateIngredientRow(i, "qty", e.target.value), style: { width: 55 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "unit", value: ing.unit, onChange: (e) => updateIngredientRow(i, "unit", e.target.value), style: { width: 65 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "ingredient", value: ing.name, onChange: (e) => updateIngredientRow(i, "name", e.target.value), style: { flex: 1 } }), /* @__PURE__ */ React.createElement("button", { onClick: () => removeIngredientRow(i), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), /* @__PURE__ */ React.createElement("button", { onClick: addIngredientRow, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12, cursor: "pointer", padding: 0, marginBottom: 8 } }, "+ add ingredient"), /* @__PURE__ */ React.createElement(Input, { placeholder: "Instructions (optional)", value: newInstructions, onChange: (e) => setNewInstructions(e.target.value), style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Nutrition per serving (optional)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "kcal", value: newCalories, onChange: (e) => setNewCalories(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "protein g", value: newProtein, onChange: (e) => setNewProtein(e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "carbs g", value: newCarbs, onChange: (e) => setNewCarbs(e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fat g", value: newFat, onChange: (e) => setNewFat(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fibre g", value: newFiber, onChange: (e) => setNewFiber(e.target.value), style: { width: 75 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "calcium mg", value: newCalcium, onChange: (e) => setNewCalcium(e.target.value), style: { width: 85 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "serving size, e.g. 100 g", value: newServingSize, onChange: (e) => setNewServingSize(e.target.value), style: { width: 150 } })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(Btn, { onClick: saveNewRecipe }, newRecipeType === "item" ? "Save item" : "Save recipe"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => setShowAddRecipe(false) }, "Cancel")));
    return /* @__PURE__ */ React.createElement("div", null, retreat && /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.gold, background: COLORS.claySoft } }, /* @__PURE__ */ React.createElement(Pill, { tone: "clay" }, "Retreat menu \u2014 ", retreat.theme), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 14, lineHeight: 1.7, color: COLORS.ink } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Breakfast:"), " ", RETREAT_CONSTANTS.breakfast), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Snack:"), " ", RETREAT_CONSTANTS.snack), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Lunch:"), " ", retreat.lunch), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "Dinner:"), " ", retreat.dinner))), /* @__PURE__ */ React.createElement(Card, { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setDay(addDaysISO(day, -1)), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u2039"), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14.5, fontWeight: 700, color: COLORS.ink } }, day === today ? "Today" : fmtDate(day)), day !== today && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft } }, fmtDate(day)), day !== today && /* @__PURE__ */ React.createElement("button", { onClick: () => setDay(today), style: { background: "none", border: "none", color: COLORS.clay, fontSize: 11, cursor: "pointer", padding: 0 } }, "back to today")), /* @__PURE__ */ React.createElement("button", { onClick: () => setDay(addDaysISO(day, 1)), style: { background: "none", border: "none", color: COLORS.green, fontSize: 18, cursor: "pointer", padding: "4px 8px" } }, "\u203A")), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Plan a day"), /* @__PURE__ */ React.createElement("div", { style: { background: COLORS.bg, border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 13 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 4 } }, "Day total"), /* @__PURE__ */ React.createElement("div", null, "Calories: ", /* @__PURE__ */ React.createElement("b", null, Math.round(dayTotals.calories)), nutritionTargets.calories != null ? ` of ${nutritionTargets.calories} kcal recommended` : " kcal (no daily target set)"), /* @__PURE__ */ React.createElement("div", null, "Protein: ", /* @__PURE__ */ React.createElement("b", null, Math.round(dayTotals.protein * 10) / 10), nutritionTargets.protein != null ? ` of ${nutritionTargets.protein} g recommended` : " g (no daily target set)"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginTop: 8, marginBottom: 4 } }, "Share of the day for each meal (%). Recommended per meal = daily target x this share."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snacks", "Snacks"]].map(([k, l]) => /* @__PURE__ */ React.createElement("label", { key: k, style: { fontSize: 12, color: COLORS.inkSoft } }, l, " ", /* @__PURE__ */ React.createElement(Input, { type: "number", min: "0", max: "100", value: mealSplit[k], onChange: (e) => setSplit(k, e.target.value), style: { width: 52, fontSize: 12, padding: "4px 6px" } })))), splitSum !== 100 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.clay, marginTop: 4 } }, "These add up to ", splitSum, "%, not 100%.")), [
      { slot: "breakfast", label: "Breakfast" },
      { slot: "lunch", label: "Lunch" },
      { slot: "dinner", label: "Dinner" },
      { slot: "snacks", label: "Snacks" }
    ].map(({ slot, label }) => {
      const items = getSlotItems(entry, slot);
      const slotTotalCal = items.reduce((sum, it) => {
        const r = it.recipeId ? recipes.find((rec) => rec.id === it.recipeId) : null;
        return sum + (r && r.calories != null ? r.calories * (it.servings || 1) : 0);
      }, 0);
      return /* @__PURE__ */ React.createElement("div", { key: slot, style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 3 } }, label), items.map((it) => {
        const recipe = it.recipeId ? recipes.find((r) => r.id === it.recipeId) : null;
        const lineCal = recipe && recipe.calories != null ? Math.round(recipe.calories * (it.servings || 1)) : null;
        return /* @__PURE__ */ React.createElement("div", { key: it.id, style: { display: "flex", alignItems: "center", gap: 6, padding: "4px 0" } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13.5, color: COLORS.ink } }, recipe ? recipe.name : it.customText, recipe && itemAmountLabel(recipe, it.servings) && /* @__PURE__ */ React.createElement("b", { style: { color: COLORS.green } }, " \xB7 ", itemAmountLabel(recipe, it.servings)), recipe && recipe.type === "item" && !recipe.servingSize && /* @__PURE__ */ React.createElement("i", { style: { color: COLORS.inkSoft, fontSize: 11.5 } }, " \xB7 serving size not set")), recipe && recipe.calories != null && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "\xD7"), /* @__PURE__ */ React.createElement(
          Input,
          {
            type: "number",
            min: "0.1",
            step: "0.5",
            value: it.servings === "" ? "" : it.servings ?? 1,
            onChange: (e) => {
              const raw = e.target.value;
              updateSlotItemServings(slot, it.id, raw === "" ? "" : parseFloat(raw));
            },
            onBlur: (e) => {
              if (e.target.value === "" || isNaN(parseFloat(e.target.value))) updateSlotItemServings(slot, it.id, 1);
            },
            style: { width: 55, fontSize: 12, padding: "4px 6px" }
          }
        )), lineCal != null && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.clay, fontWeight: 600, width: 62, textAlign: "right", flexShrink: 0 } }, lineCal, " kcal"), recipe && recipe.calories == null && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: COLORS.inkSoft } }, "no nutrition info"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeSlotItem(slot, it.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"));
      }), (() => {
        const sn = slotNutrition(slot);
        const rk = recFor(slot, "calories");
        const rp = recFor(slot, "protein");
        return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, textAlign: "right", paddingTop: 2, paddingRight: 24 } }, /* @__PURE__ */ React.createElement("div", null, label, " calories: ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, color: COLORS.ink } }, sn.kcal), rk != null && ` of ${rk} kcal recommended`), /* @__PURE__ */ React.createElement("div", null, label, " protein: ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, color: COLORS.ink } }, sn.pro, " g"), rp != null && ` of ${rp} g recommended`));
      })(), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 4 } }, /* @__PURE__ */ React.createElement(
        RecipeAutocomplete,
        {
          recipes,
          placeholder: `Add to ${label.toLowerCase()}\u2026`,
          onSelectRecipe: (recipeId) => addSlotItem(slot, { recipeId, servings: 1 }),
          onSelectCustom: (text) => addSlotItem(slot, { recipeId: null, customText: text })
        }
      )));
    }), /* @__PURE__ */ React.createElement(Input, { placeholder: "Notes", value: entry.notes, onChange: (e) => update("notes", e.target.value), style: { marginTop: 4 } }), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, paddingTop: 10, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("copy"), onToggle: () => toggleSection("copy") }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 600, color: COLORS.ink } }, "Copy from another day")), !isCollapsed("copy") && /* @__PURE__ */ React.createElement("div", { style: { padding: 10, background: COLORS.greenSoft, borderRadius: 8, marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "From"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: copyFromDate, onChange: (e) => setCopyFromDate(e.target.value) }), /* @__PURE__ */ React.createElement(Select, { value: copySourceSlot, onChange: (e) => setCopySourceSlot(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "breakfast" }, "Breakfast"), /* @__PURE__ */ React.createElement("option", { value: "lunch" }, "Lunch"), /* @__PURE__ */ React.createElement("option", { value: "dinner" }, "Dinner"), /* @__PURE__ */ React.createElement("option", { value: "snacks" }, "Snacks")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "into"), /* @__PURE__ */ React.createElement(Select, { value: copyTargetSlot, onChange: (e) => setCopyTargetSlot(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "breakfast" }, "Breakfast"), /* @__PURE__ */ React.createElement("option", { value: "lunch" }, "Lunch"), /* @__PURE__ */ React.createElement("option", { value: "dinner" }, "Dinner"), /* @__PURE__ */ React.createElement("option", { value: "snacks" }, "Snacks")), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: copyMealSlot }, "Copy this meal")), /* @__PURE__ */ React.createElement(Btn, { onClick: copyEntireDay }, "Copy entire day"), copyMessage && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.green, fontWeight: 600, marginTop: 6 } }, "\u2713 ", copyMessage), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginTop: 6 } }, "Copying replaces whatever's already in that slot (or the whole day) for ", fmtDate(day), ".")))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Nutrition"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Daily targets"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "kcal", type: "number", value: nutritionTargets.calories ?? "", onChange: (e) => setTarget("calories", e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "protein g", type: "number", value: nutritionTargets.protein ?? "", onChange: (e) => setTarget("protein", e.target.value), style: { width: 85 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "carbs g", type: "number", value: nutritionTargets.carbs ?? "", onChange: (e) => setTarget("carbs", e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fat g", type: "number", value: nutritionTargets.fat ?? "", onChange: (e) => setTarget("fat", e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fibre g", type: "number", value: nutritionTargets.fiber ?? "", onChange: (e) => setTarget("fiber", e.target.value), style: { width: 75 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "calcium mg", type: "number", value: nutritionTargets.calcium ?? "", onChange: (e) => setTarget("calcium", e.target.value), style: { width: 85 } })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 6 } }, "Quick log \u2014 for anything not tied to a saved recipe"), (entry.extraLogs || []).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, entry.extraLogs.map((ex) => /* @__PURE__ */ React.createElement("div", { key: ex.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "4px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 13, color: COLORS.ink } }, ex.label), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, ex.calories, " kcal", ex.protein ? ` \xB7 ${ex.protein}p` : "", ex.carbs ? ` \xB7 ${ex.carbs}c` : "", ex.fat ? ` \xB7 ${ex.fat}f` : "", ex.fiber ? ` \xB7 ${ex.fiber}fibre` : "", ex.calcium ? ` \xB7 ${ex.calcium}mg calcium` : ""), /* @__PURE__ */ React.createElement("button", { onClick: () => removeQuickLog(ex.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715")))), /* @__PURE__ */ React.createElement(Input, { placeholder: "What did you have?", value: quickLogLabel, onChange: (e) => setQuickLogLabel(e.target.value), style: { width: "100%", marginBottom: 6 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "kcal", type: "number", value: quickLogCalories, onChange: (e) => setQuickLogCalories(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "protein g", type: "number", value: quickLogProtein, onChange: (e) => setQuickLogProtein(e.target.value), style: { width: 85 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "carbs g", type: "number", value: quickLogCarbs, onChange: (e) => setQuickLogCarbs(e.target.value), style: { width: 80 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fat g", type: "number", value: quickLogFat, onChange: (e) => setQuickLogFat(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "fibre g", type: "number", value: quickLogFiber, onChange: (e) => setQuickLogFiber(e.target.value), style: { width: 75 } }), /* @__PURE__ */ React.createElement(Input, { placeholder: "calcium mg", type: "number", value: quickLogCalcium, onChange: (e) => setQuickLogCalcium(e.target.value), style: { width: 85 } }), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: addQuickLog }, "Add")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 6 } }, "Totals for ", fmtDate(day)), [
      { key: "calories", label: "Calories", unit: "" },
      { key: "protein", label: "Protein", unit: "g" },
      { key: "carbs", label: "Carbs", unit: "g" },
      { key: "fat", label: "Fat", unit: "g" },
      { key: "fiber", label: "Fibre", unit: "g" },
      { key: "calcium", label: "Calcium", unit: "mg" }
    ].map(({ key, label, unit }) => {
      const target = nutritionTargets[key];
      const value = Math.round(dayTotals[key] * 10) / 10;
      const pct = target ? Math.max(0, Math.min(100, value / target * 100)) : 0;
      const remaining = target != null ? Math.round((target - value) * 10) / 10 : null;
      return /* @__PURE__ */ React.createElement("div", { key, style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12.5, color: COLORS.ink, marginBottom: 3 } }, /* @__PURE__ */ React.createElement("span", null, label), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, value, unit, target ? ` / ${target}${unit}` : "")), target ? /* @__PURE__ */ React.createElement("div", { style: { height: 6, background: COLORS.line, borderRadius: 3, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { height: "100%", width: `${pct}%`, background: pct > 100 ? COLORS.clay : COLORS.green } })) : null, remaining != null && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: remaining > 0 ? COLORS.clay : COLORS.green, marginTop: 3 } }, remaining > 0 ? `${remaining}${unit} left today` : remaining === 0 ? "Goal reached exactly" : `${Math.abs(remaining)}${unit} over goal`));
    }), dayFilledSlots > 0 && dayLoggedSlots < dayFilledSlots && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.clay, marginTop: 6 } }, dayLoggedSlots, " of ", dayFilledSlots, " planned meal", dayFilledSlots === 1 ? "" : "s", " today ", dayFilledSlots === 1 ? "has" : "have", " nutrition data \u2014 totals above are a partial picture. Custom-typed meals and recipes without nutrition info aren't counted."), dayFilledSlots === 0 && (entry.extraLogs || []).length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "Nothing planned for this day yet.")), nutTrendData.length > 0 && /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Only counts days where at least one meal is linked to a recipe with nutrition info attached." }, "Nutrition trends"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, [["30", "30 days"], ["90", "90 days"], ["365", "1 year"], ["all", "All time"], ["custom", "Custom"]].map(([val, label]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: val,
        onClick: () => setNutTrendRange(val),
        style: {
          padding: "5px 12px",
          borderRadius: 999,
          fontSize: 12.5,
          cursor: "pointer",
          fontFamily: "inherit",
          border: `1px solid ${nutTrendRange === val ? COLORS.green : COLORS.line}`,
          background: nutTrendRange === val ? COLORS.green : "transparent",
          color: nutTrendRange === val ? "#fff" : COLORS.inkSoft
        }
      },
      label
    ))), nutTrendRange === "custom" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: nutTrendCustomStart, onChange: (e) => setNutTrendCustomStart(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft, alignSelf: "center" } }, "to"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: nutTrendCustomEnd, onChange: (e) => setNutTrendCustomEnd(e.target.value), style: { width: 150 } })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginTop: 6, marginBottom: 4 } }, "Calories"), /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 200 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: nutTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 50", "dataMax + 50"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), nutritionTargets.calories != null && /* @__PURE__ */ React.createElement(ReferenceLine, { y: nutritionTargets.calories, stroke: COLORS.gold, strokeDasharray: "4 4" }), /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: "calories", stroke: COLORS.green, strokeWidth: 2, dot: { r: 3 }, connectNulls: true })))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 16, marginBottom: 4 } }, MACRO_PICKER_FIELDS.map((f) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: f.key,
        onClick: () => setSelectedMacro(f.key),
        style: {
          padding: "4px 10px",
          borderRadius: 999,
          fontSize: 12,
          cursor: "pointer",
          fontFamily: "inherit",
          border: `1px solid ${selectedMacro === f.key ? COLORS.green : COLORS.line}`,
          background: selectedMacro === f.key ? COLORS.green : "transparent",
          color: selectedMacro === f.key ? "#fff" : COLORS.inkSoft
        }
      },
      f.label
    ))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.ink, marginBottom: 4 } }, selectedMacroField.label, " (", selectedMacroField.unit, ")"), /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: 200 } }, /* @__PURE__ */ React.createElement(ResponsiveContainer, null, /* @__PURE__ */ React.createElement(LineChart, { data: nutTrendData }, /* @__PURE__ */ React.createElement(CartesianGrid, { stroke: COLORS.line }), /* @__PURE__ */ React.createElement(XAxis, { dataKey: "date", fontSize: 11, stroke: COLORS.inkSoft }), /* @__PURE__ */ React.createElement(YAxis, { fontSize: 11, stroke: COLORS.inkSoft, domain: ["dataMin - 5", "dataMax + 5"], tickFormatter: niceTick }), /* @__PURE__ */ React.createElement(Tooltip, null), nutritionTargets[selectedMacro] != null && /* @__PURE__ */ React.createElement(ReferenceLine, { y: nutritionTargets[selectedMacro], stroke: COLORS.gold, strokeDasharray: "4 4" }), /* @__PURE__ */ React.createElement(Line, { type: "monotone", dataKey: selectedMacro, stroke: COLORS.slate, strokeWidth: 2, dot: { r: 3 }, connectNulls: true }))))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("prelog"), onToggle: () => toggleSection("prelog") }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "For anything you eat on repeat \u2014 set it once across several days at once. Each day stays fully editable afterward through 'Plan a day' above if your plan changes." }, "Pre-log for several days")), !isCollapsed("prelog") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement(Select, { value: bulkSlot, onChange: (e) => setBulkSlot(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "breakfast" }, "Breakfast"), /* @__PURE__ */ React.createElement("option", { value: "lunch" }, "Lunch"), /* @__PURE__ */ React.createElement("option", { value: "dinner" }, "Dinner"), /* @__PURE__ */ React.createElement("option", { value: "snacks" }, "Snacks")), /* @__PURE__ */ React.createElement(
      RecipeAutocomplete,
      {
        recipes,
        placeholder: "Search recipes\u2026",
        onSelectRecipe: (id) => setBulkRecipeChoice(id),
        onSelectCustom: (text) => {
          setBulkRecipeChoice("__custom__");
          setBulkCustomText(text);
        }
      }
    ), bulkRecipeChoice !== "__custom__" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "\xD7"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "0.1", step: "0.5", value: bulkServings, onChange: (e) => setBulkServings(parseFloat(e.target.value) || 1), style: { width: 55 } }))), bulkRecipeChoice !== "__custom__" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.ink, marginBottom: 8 } }, "Selected: ", /* @__PURE__ */ React.createElement("b", null, (recipes.find((r) => r.id === bulkRecipeChoice) || {}).name), /* @__PURE__ */ React.createElement("button", { onClick: () => setBulkRecipeChoice("__custom__"), style: { marginLeft: 8, background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "clear")), /* @__PURE__ */ React.createElement(Input, { placeholder: "\u2026or type something custom", value: bulkRecipeChoice === "__custom__" ? bulkCustomText : "", onChange: (e) => {
      setBulkRecipeChoice("__custom__");
      setBulkCustomText(e.target.value);
    }, style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: bulkStartDate, onChange: (e) => setBulkStartDate(e.target.value) }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "for"), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", value: bulkDays, onChange: (e) => setBulkDays(e.target.value), style: { width: 60 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "day(s)"), /* @__PURE__ */ React.createElement(Btn, { onClick: applyBulkMealFill }, "Set")), bulkMessage && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.green, fontWeight: 600 } }, "\u2713 ", bulkMessage), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginTop: 6 } }, "This overwrites that slot on the selected days if something's already there."))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("items"), onToggle: () => toggleSection("items") }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Single ingredients \u2014 chicken thigh, cherry tomatoes, avocado, etc. Add these to a meal slot on their own, or combine several into a recipe below." }, "Individual items")), !isCollapsed("items") && /* @__PURE__ */ React.createElement(React.Fragment, null, recipes.filter((r) => r.type === "item").length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 10 } }, "No individual items yet.") : [...recipes].filter((r) => r.type === "item").sort(recipeCompare).map(renderRecipeRow), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("button", { onClick: previewServingSizes, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Fill in known serving sizes")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("button", { onClick: previewItemUpdates, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Apply 7 Dec label and weight updates")), updPreview && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${COLORS.gold}`, borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 12.5 } }, updPreview.changes.length === 0 && updPreview.adds.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft } }, "Nothing to do. These updates are already in.") : /* @__PURE__ */ React.createElement(React.Fragment, null, updPreview.changes.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 6 } }, updPreview.changes.length, " existing items would be corrected (macros, ingredient line, serving size):"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, updPreview.changes.map((c) => /* @__PURE__ */ React.createElement("div", { key: c.id, style: { padding: "2px 0" } }, c.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, c.from, " to ", c.u.calories, " kcal, ", c.u.servingSize))))), updPreview.adds.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 6 } }, updPreview.adds.length, " new items would be added:"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, updPreview.adds.map((a) => /* @__PURE__ */ React.createElement("div", { key: a.name, style: { padding: "2px 0" } }, a.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, a.calories, " kcal, ", a.protein, " g protein"))))), /* @__PURE__ */ React.createElement("button", { onClick: applyItemUpdates, style: { background: COLORS.green, color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12.5, cursor: "pointer", marginRight: 8 } }, "Apply")), /* @__PURE__ */ React.createElement("button", { onClick: () => setUpdPreview(null), style: { background: "none", border: "none", color: COLORS.slate, fontSize: 12.5, cursor: "pointer" } }, updPreview.changes.length === 0 && updPreview.adds.length === 0 ? "Close" : "Cancel")), sizePreview && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${COLORS.gold}`, borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 12.5 } }, sizePreview.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft } }, "Nothing to fill in. Every item I have a size for already has one.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 6 } }, sizePreview.length, " items would get a serving size:"), /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 8 } }, sizePreview.map((m) => /* @__PURE__ */ React.createElement("div", { key: m.id, style: { padding: "2px 0" } }, m.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, "to ", m.size)))), /* @__PURE__ */ React.createElement("button", { onClick: applyServingSizes, style: { background: COLORS.green, color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12.5, cursor: "pointer", marginRight: 8 } }, "Apply")), /* @__PURE__ */ React.createElement("button", { onClick: () => setSizePreview(null), style: { background: "none", border: "none", color: COLORS.slate, fontSize: 12.5, cursor: "pointer" } }, sizePreview.length === 0 ? "Close" : "Cancel")), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 4 } }, "Or paste one or more items. Put a blank line between items. Optional lines: Serves 1, Serving size: 200 g, Macros: 302 kcal | 61g protein | 0g carbs | 6.3g fat"), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: itemPasteText,
        onChange: (e) => {
          setItemPasteText(e.target.value);
          setItemPasteMsg("");
        },
        placeholder: "Chicken breast, grilled, skinless (200 g cooked weight)\nServes 1\nServing size: 200 g cooked\nMacros: 302 kcal | 61g protein | 0g carbs | 6.3g fat",
        style: { width: "100%", minHeight: 90, border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit", marginBottom: 8 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: parsePastedItems }, "Parse & add items"), itemPasteMsg && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.green, fontWeight: 600, marginTop: 6 } }, "\u2713 ", itemPasteMsg)), showAddRecipe && newRecipeType === "item" ? addForm : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, marginTop: 10 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
      setNewRecipeType("item");
      setShowAddRecipe(true);
    }, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, "+ add individual item")))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("recipes"), onToggle: () => toggleSection("recipes") }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Add manually, or paste a recipe \u2014 name on the first line, then ingredients (either '2 cup flour' or 'Flour \u2013 2 cups', bulleted or not, with an optional Serves line and Ingredients/Method headers), then instructions. A 'Macros: 269 kcal | 30g protein | ...' summary line anywhere fills in the nutrition fields too." }, "Recipes")), !isCollapsed("recipes") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
      Input,
      {
        value: recipeSearch,
        onChange: (e) => setRecipeSearch(e.target.value),
        placeholder: "Search recipes by name or ingredient...",
        style: { width: "100%", marginBottom: 8 }
      }
    ), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "Order by"), /* @__PURE__ */ React.createElement(Select, { value: recipeSort, onChange: (e) => setRecipeSort(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "name" }, "Name, grouped by meal type"), /* @__PURE__ */ React.createElement("option", { value: "calAsc" }, "Calories, lowest first"), /* @__PURE__ */ React.createElement("option", { value: "calDesc" }, "Calories, highest first"), /* @__PURE__ */ React.createElement("option", { value: "proDesc" }, "Protein, highest first"), /* @__PURE__ */ React.createElement("option", { value: "proAsc" }, "Protein, lowest first")), /* @__PURE__ */ React.createElement("button", { onClick: previewAutoSort, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, "Auto-sort soups, salads, breads")), sortPreview && /* @__PURE__ */ React.createElement("div", { style: { border: `1px solid ${COLORS.gold}`, borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 12.5 } }, sortPreview.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft } }, "Nothing to move. Every obvious soup, salad and bread is already in its category.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 600, marginBottom: 6 } }, sortPreview.length, " recipes would move (this replaces their current Breakfast/Lunch/Dinner/Snack label):"), /* @__PURE__ */ React.createElement("div", { style: { maxHeight: 220, overflowY: "auto", marginBottom: 8 } }, sortPreview.map((m) => /* @__PURE__ */ React.createElement("div", { key: m.id, style: { padding: "2px 0" } }, m.name, " ", /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.inkSoft } }, "(", m.from ? MEAL_TYPES.find((t) => t.key === m.from)?.label : "Unsorted", " to ", MEAL_TYPES.find((t) => t.key === m.to).label, ")")))), /* @__PURE__ */ React.createElement("button", { onClick: applyAutoSort, style: { background: COLORS.green, color: "#fff", border: "none", borderRadius: 6, padding: "6px 12px", fontSize: 12.5, cursor: "pointer", marginRight: 8 } }, "Move them")), /* @__PURE__ */ React.createElement("button", { onClick: () => setSortPreview(null), style: { background: "none", border: "none", color: COLORS.slate, fontSize: 12.5, cursor: "pointer" } }, sortPreview.length === 0 ? "Close" : "Cancel")), !showAddRecipe || newRecipeType !== "recipe" ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
      setNewRecipeType("recipe");
      setShowAddRecipe(true);
    }, style: { background: "none", border: "none", color: COLORS.green, fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0 } }, "+ add recipe manually")) : addForm, /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 4 } }, "Or paste a recipe to parse automatically"), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: pasteText,
        onChange: (e) => setPasteText(e.target.value),
        placeholder: "Mushroom Risotto\n1 cup arborio rice\n250 g mixed mushrooms\nSaut\xE9 mushrooms, add rice, stock gradually...",
        style: { width: "100%", minHeight: 90, border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: 8, fontSize: 13, fontFamily: "inherit", marginBottom: 8 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: parsePastedRecipe }, "Parse & add")), (() => {
      const q = recipeSearch.trim().toLowerCase();
      const matching = [...recipes].filter((r) => r.type !== "item").filter((r) => {
        if (!q) return true;
        if (r.name.toLowerCase().includes(q)) return true;
        return (r.ingredients || []).some((ing) => ing.name.toLowerCase().includes(q));
      }).sort(recipeCompare);
      if (recipes.filter((r) => r.type !== "item").length === 0) {
        return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 10 } }, "No recipes yet.");
      }
      if (matching.length === 0) {
        return /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft, marginBottom: 10 } }, 'No recipes match "', recipeSearch, '".');
      }
      if (recipeSort !== "name") {
        return /* @__PURE__ */ React.createElement("div", null, matching.map(renderRecipeRow));
      }
      const groupOrder = [...MEAL_TYPES.map((m) => m.key), "unsorted"];
      const groupLabel = (key) => key === "unsorted" ? "Unsorted" : MEAL_TYPES.find((m) => m.key === key).label;
      return groupOrder.map((key) => {
        const group = matching.filter((r) => (r.mealType || "unsorted") === key);
        if (group.length === 0) return null;
        return /* @__PURE__ */ React.createElement("div", { key, style: { marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, fontWeight: 700, color: COLORS.clay, textTransform: "uppercase", letterSpacing: 0.3, marginTop: 10, marginBottom: 2 } }, groupLabel(key)), group.map(renderRecipeRow));
      });
    })())), /* @__PURE__ */ React.createElement(Card, { style: { borderColor: COLORS.gold } }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Aggregates ingredients from every recipe-linked meal in the range. Meals without a linked recipe show up as a reminder list underneath instead." }, "Shopping list"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: rangeStart, onChange: (e) => setRangeStart(e.target.value) }), /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", max: "30", value: rangeDays, onChange: (e) => setRangeDays(e.target.value), style: { width: 70 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "days"), /* @__PURE__ */ React.createElement(Btn, { tone: "clay", onClick: generateShoppingList, style: { background: COLORS.clay } }, "Generate")), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: COLORS.ink, marginBottom: 10, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: includeGroceryTodos, onChange: (e) => setIncludeGroceryTodos(e.target.checked), style: { accentColor: COLORS.green, width: 15, height: 15 } }), "Include my Grocery Shopping to-do items (", groceryPoolItems.length, ")"), shoppingList && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 8 } }, shoppingList.range), shoppingList.items.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft } }, "Nothing to list \u2014 no recipe-linked meals in this range", includeGroceryTodos ? ", and nothing in your Grocery Shopping to-do category" : "", ".") : SHOPPING_CATEGORY_DISPLAY_ORDER.map((catName) => {
      const catItems = shoppingList.items.filter((i) => (i.category || "Other") === catName);
      if (catItems.length === 0) return null;
      const byName = {};
      catItems.forEach((i) => {
        const k = i.name.toLowerCase();
        if (!byName[k]) byName[k] = [];
        byName[k].push(i);
      });
      const nameGroups = Object.values(byName).sort((a, b) => a[0].name.localeCompare(b[0].name));
      return /* @__PURE__ */ React.createElement("div", { key: catName, style: { marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: COLORS.clay, textTransform: "uppercase", letterSpacing: 0.3, marginTop: 8, marginBottom: 2 } }, catName), nameGroups.map(
        (group) => group.length === 1 ? /* @__PURE__ */ React.createElement("div", { key: group[0].id, style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: group[0].done, onChange: () => toggleShoppingItem(group[0].id), style: { accentColor: COLORS.green, width: 15, height: 15 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.ink, textDecoration: group[0].done ? "line-through" : "none", opacity: group[0].done ? 0.5 : 1 } }, group[0].qty, " ", group[0].unit, " ", group[0].name)) : /* @__PURE__ */ React.createElement("div", { key: group[0].name, style: { padding: "4px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 600, color: COLORS.ink, marginBottom: 2 } }, group[0].name), group.map((i) => /* @__PURE__ */ React.createElement("div", { key: i.id, style: { display: "flex", alignItems: "center", gap: 8, paddingLeft: 14, padding: "2px 0 2px 14px" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: i.done, onChange: () => toggleShoppingItem(i.id), style: { accentColor: COLORS.green, width: 15, height: 15 } }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, textDecoration: i.done ? "line-through" : "none", opacity: i.done ? 0.5 : 1 } }, i.qty, " ", i.unit))))
      ));
    }), shoppingList.items.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: printShoppingList }, "\u{1F5A8} Print / Save as PDF"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: downloadShoppingListWord }, "\u{1F4DD} Download as Word doc")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginTop: 4 } }, 'Tick whatever you actually want from this trip first \u2014 only ticked items go on either one. The Word doc adds a blank "My items" section at the end to type your usual extras into.')), shoppingList.unmatched && shoppingList.unmatched.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, fontWeight: 700, color: COLORS.clay, marginBottom: 4 } }, "Not itemised (no recipe linked) \u2014 plan for these separately:"), shoppingList.unmatched.map((u, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { fontSize: 12, color: COLORS.inkSoft, padding: "2px 0" } }, u))))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Logged days"), Object.keys(meals).sort().reverse().slice(0, 10).map((d) => /* @__PURE__ */ React.createElement("div", { key: d, style: { padding: "6px 0", borderBottom: `1px solid ${COLORS.line}`, fontSize: 13 } }, /* @__PURE__ */ React.createElement("div", { style: { color: COLORS.inkSoft, fontSize: 11.5 } }, fmtDate(d)), /* @__PURE__ */ React.createElement("div", null, ["breakfast", "lunch", "dinner", "snacks"].map((sl) => mealSlotDisplayText(getSlotItems(meals[d], sl), recipes)).filter(Boolean).join(" \xB7 "))))));
  }
  function PoolNotes({ value, onChange, label }) {
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, fontWeight: 700, color: COLORS.inkSoft, marginBottom: 3 } }, "Notes", label ? ` \u2014 ${label}` : ""), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: value || "",
        onChange: (e) => onChange(e.target.value),
        placeholder: "Jot down thoughts, ideas, things to remember\u2026",
        rows: Math.min(14, Math.max(3, (value || "").split("\n").length + 1)),
        style: { width: "100%", fontSize: 14, lineHeight: 1.45, fontFamily: "inherit", padding: "8px 10px", borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card, color: COLORS.ink, resize: "vertical", boxSizing: "border-box" }
      }
    ));
  }
  function TodoTab({ poolNotes, setPoolNotes, todos, setTodos, weeklyPool, setWeeklyPool, todayPicks, setTodayPicks, poolDone, dismissedIds, setDismissedIds, recurringTasks, setRecurringTasks, recurringDone, focusItems, setFocusItems, focusDone, today }) {
    const [text, setText] = useState("");
    const [date, setDate] = useState(todayISO());
    const [poolText, setPoolText] = useState("");
    const [poolCategory, setPoolCategory] = useState("sewing");
    const [editingPoolId, setEditingPoolId] = useState(null);
    const [editPoolText, setEditPoolText] = useState("");
    const [newRecurringText, setNewRecurringText] = useState("");
    const [newRecurringFrequency, setNewRecurringFrequency] = useState("weekly");
    const [newRecurringDayOfWeek, setNewRecurringDayOfWeek] = useState("1");
    const [newRecurringDayOfMonth, setNewRecurringDayOfMonth] = useState("1");
    const [newRecurringIntervalDays, setNewRecurringIntervalDays] = useState("2");
    const [newRecurringIntervalMonths, setNewRecurringIntervalMonths] = useState("3");
    const [newRecurringAnchorDate, setNewRecurringAnchorDate] = useState(todayISO());
    const [newRecurringStartDate, setNewRecurringStartDate] = useState(todayISO());
    const [newRecurringEndDate, setNewRecurringEndDate] = useState("");
    const [editingRecurringId, setEditingRecurringId] = useState(null);
    const [newFocusText, setNewFocusText] = useState("");
    const [historySearch, setHistorySearch] = useState("");
    const historyResults = (() => {
      const q = historySearch.trim().toLowerCase();
      if (!q) return [];
      const results = [];
      (todos || []).forEach((t) => {
        if (t.source !== "manual" || !t.done || !t.text) return;
        if (t.text.toLowerCase().includes(q)) results.push({ date: t.date, text: t.text, type: "To-do" });
      });
      (weeklyPool || []).forEach((p) => {
        if (!p.text || !p.text.toLowerCase().includes(q)) return;
        Object.keys(poolDone || {}).forEach((d) => {
          if ((poolDone[d] || []).includes(p.id)) results.push({ date: d, text: p.text, type: poolCategoryLabel(p) });
        });
      });
      (recurringTasks || []).forEach((t) => {
        if (!t.text || !t.text.toLowerCase().includes(q)) return;
        Object.keys(recurringDone || {}).forEach((d) => {
          if ((recurringDone[d] || []).includes(t.id)) results.push({ date: d, text: t.text, type: "Recurring" });
        });
      });
      return results.sort((a, b) => b.date.localeCompare(a.date));
    })();
    if (!todos) return null;
    const addFocusItem = () => {
      if (!newFocusText.trim()) return;
      setFocusItems([...focusItems, { id: "focus-" + Date.now(), text: newFocusText.trim() }]);
      setNewFocusText("");
    };
    const removeFocusItem = (id) => setFocusItems(focusItems.filter((f) => f.id !== id));
    const moveFocusItem = (id, direction) => {
      const idx = focusItems.findIndex((f) => f.id === id);
      const swapIdx = idx + direction;
      if (idx === -1 || swapIdx < 0 || swapIdx >= focusItems.length) return;
      const next = [...focusItems];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      setFocusItems(next);
    };
    const [newFocusStepText, setNewFocusStepText] = useState({});
    const [editingFocusId, setEditingFocusId] = useState(null);
    const [editFocusText, setEditFocusText] = useState("");
    const startEditFocus = (f) => {
      setEditingFocusId(f.id);
      setEditFocusText(f.text);
    };
    const saveEditFocus = (id) => {
      if (editFocusText.trim()) setFocusItems(focusItems.map((f) => f.id === id ? { ...f, text: editFocusText.trim() } : f));
      setEditingFocusId(null);
    };
    const [expandedSteps, setExpandedSteps] = useState({});
    const toggleStepsExpanded = (focusId) => setExpandedSteps({ ...expandedSteps, [focusId]: !expandedSteps[focusId] });
    const addFocusStep = (focusId, text2) => {
      if (!text2.trim()) return;
      setFocusItems(focusItems.map((f) => f.id === focusId ? { ...f, steps: [...f.steps || [], { id: "fstep-" + Date.now(), text: text2.trim(), done: false }] } : f));
    };
    const toggleFocusStepDone = (focusId, stepId) => {
      setFocusItems(focusItems.map((f) => f.id === focusId ? { ...f, steps: (f.steps || []).map((s) => s.id === stepId ? { ...s, done: !s.done } : s) } : f));
    };
    const removeFocusStep = (focusId, stepId) => {
      setFocusItems(focusItems.map((f) => f.id === focusId ? { ...f, steps: (f.steps || []).filter((s) => s.id !== stepId) } : f));
    };
    const moveFocusStep = (focusId, stepId, direction) => {
      setFocusItems(focusItems.map((f) => {
        if (f.id !== focusId) return f;
        const steps = f.steps || [];
        const idx = steps.findIndex((s) => s.id === stepId);
        const swapIdx = idx + direction;
        if (idx === -1 || swapIdx < 0 || swapIdx >= steps.length) return f;
        const next = [...steps];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        return { ...f, steps: next };
      }));
    };
    const [editingFocusStepId, setEditingFocusStepId] = useState(null);
    const [editFocusStepText, setEditFocusStepText] = useState("");
    const startEditFocusStep = (s) => {
      setEditingFocusStepId(s.id);
      setEditFocusStepText(s.text);
    };
    const saveEditFocusStep = (focusId, stepId) => {
      if (editFocusStepText.trim()) {
        setFocusItems(focusItems.map((f) => f.id === focusId ? { ...f, steps: (f.steps || []).map((s) => s.id === stepId ? { ...s, text: editFocusStepText.trim() } : s) } : f));
      }
      setEditingFocusStepId(null);
    };
    const dismiss = (id) => {
      if (!dismissedIds.includes(id)) setDismissedIds([...dismissedIds, id]);
    };
    const add = () => {
      if (!text) return;
      setTodos([...todos, { id: "t-" + Date.now(), date, text, source: "manual", done: false }]);
      setText("");
    };
    const addForTomorrow = () => {
      if (!text) return;
      setTodos([...todos, { id: "t-" + Date.now(), date: addDaysISO(today, 1), text, source: "manual", done: false }]);
      setText("");
    };
    const upcoming = [...todos].filter((t) => t.source === "calendar" || t.source === "calendar-live").sort((a, b) => a.date.localeCompare(b.date));
    const addPoolItem = () => {
      if (!poolText) return;
      setWeeklyPool([...weeklyPool, { id: "pool-" + Date.now(), text: poolText, category: poolCategory }]);
      setPoolText("");
    };
    const removePoolItem = (id) => {
      setWeeklyPool(weeklyPool.filter((p) => p.id !== id));
      dismiss(id);
      const next = {};
      Object.entries(todayPicks).forEach(([d, ids]) => {
        next[d] = ids.filter((i) => i !== id);
      });
      setTodayPicks(next);
    };
    const moveItem = (id, newCategory) => {
      setWeeklyPool(weeklyPool.map((p) => p.id === id ? { ...p, category: newCategory } : p));
    };
    const startEditPool = (p) => {
      setEditingPoolId(p.id);
      setEditPoolText(p.text);
    };
    const saveEditPool = (id) => {
      if (editPoolText.trim()) setWeeklyPool(weeklyPool.map((p) => p.id === id ? { ...p, text: editPoolText.trim() } : p));
      setEditingPoolId(null);
    };
    const movePoolItem = (id, direction) => {
      const item = weeklyPool.find((p) => p.id === id);
      if (!item) return;
      const sameCategory = weeklyPool.filter((p) => categoryOf(p) === categoryOf(item));
      const idx = sameCategory.findIndex((p) => p.id === id);
      const swapIdx = idx + direction;
      if (swapIdx < 0 || swapIdx >= sameCategory.length) return;
      const otherId = sameCategory[swapIdx].id;
      const fullIdxA = weeklyPool.findIndex((p) => p.id === id);
      const fullIdxB = weeklyPool.findIndex((p) => p.id === otherId);
      const next = [...weeklyPool];
      [next[fullIdxA], next[fullIdxB]] = [next[fullIdxB], next[fullIdxA]];
      setWeeklyPool(next);
    };
    const movePoolItemToTop = (id) => {
      const item = weeklyPool.find((p) => p.id === id);
      if (!item) return;
      const category = categoryOf(item);
      const rest = weeklyPool.filter((p) => p.id !== id);
      const firstSameCategoryIdx = rest.findIndex((p) => categoryOf(p) === category);
      const next = [...rest];
      next.splice(firstSameCategoryIdx === -1 ? 0 : firstSameCategoryIdx, 0, item);
      setWeeklyPool(next);
    };
    const [expandedPoolSteps, setExpandedPoolSteps] = useState({});
    const [newPoolStepText, setNewPoolStepText] = useState({});
    const togglePoolStepsExpanded = (poolId) => setExpandedPoolSteps({ ...expandedPoolSteps, [poolId]: !expandedPoolSteps[poolId] });
    const addPoolStep = (poolId, text2) => {
      if (!text2.trim()) return;
      setWeeklyPool(weeklyPool.map((p) => p.id === poolId ? { ...p, steps: [...p.steps || [], { id: "pstep-" + Date.now(), text: text2.trim(), done: false }] } : p));
    };
    const togglePoolStepDone = (poolId, stepId) => {
      setWeeklyPool(weeklyPool.map((p) => p.id === poolId ? { ...p, steps: (p.steps || []).map((s) => s.id === stepId ? { ...s, done: !s.done } : s) } : p));
    };
    const removePoolStep = (poolId, stepId) => {
      setWeeklyPool(weeklyPool.map((p) => p.id === poolId ? { ...p, steps: (p.steps || []).filter((s) => s.id !== stepId) } : p));
    };
    const movePoolStep = (poolId, stepId, direction) => {
      setWeeklyPool(weeklyPool.map((p) => {
        if (p.id !== poolId) return p;
        const steps = p.steps || [];
        const idx = steps.findIndex((s) => s.id === stepId);
        const swapIdx = idx + direction;
        if (idx === -1 || swapIdx < 0 || swapIdx >= steps.length) return p;
        const next = [...steps];
        [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
        return { ...p, steps: next };
      }));
    };
    const [editingPoolStepId, setEditingPoolStepId] = useState(null);
    const [editPoolStepText, setEditPoolStepText] = useState("");
    const startEditPoolStep = (s) => {
      setEditingPoolStepId(s.id);
      setEditPoolStepText(s.text);
    };
    const saveEditPoolStep = (poolId, stepId) => {
      if (editPoolStepText.trim()) {
        setWeeklyPool(weeklyPool.map((p) => p.id === poolId ? { ...p, steps: (p.steps || []).map((s) => s.id === stepId ? { ...s, text: editPoolStepText.trim() } : s) } : p));
      }
      setEditingPoolStepId(null);
    };
    const picksToday = todayPicks[today] || [];
    const togglePick = (id) => {
      const cur = todayPicks[today] || [];
      if (cur.includes(id)) {
        setTodayPicks({ ...todayPicks, [today]: cur.filter((i) => i !== id) });
        return;
      }
      const item = weeklyPool.find((p) => p.id === id);
      if (!item) return;
      setTodos([...todos, { id: "t-" + Date.now(), date: today, text: item.text, source: "manual", done: false }]);
      setWeeklyPool(weeklyPool.filter((p) => p.id !== id));
    };
    const renderPoolGroup = (items) => items.map((p, i) => {
      const editing = editingPoolId === p.id;
      return /* @__PURE__ */ React.createElement("div", { key: p.id, style: { padding: "10px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", flexShrink: 0, marginTop: 1 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => movePoolItem(p.id, -1), disabled: i === 0, style: { background: "none", border: "none", color: i === 0 ? COLORS.line : COLORS.inkSoft, cursor: i === 0 ? "default" : "pointer", fontSize: 12, lineHeight: 1, padding: "1px 4px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => movePoolItem(p.id, 1), disabled: i === items.length - 1, style: { background: "none", border: "none", color: i === items.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: i === items.length - 1 ? "default" : "pointer", fontSize: 12, lineHeight: 1, padding: "1px 4px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: picksToday.includes(p.id), onChange: () => togglePick(p.id), style: { accentColor: COLORS.clay, width: 16, height: 16, marginTop: 3, flexShrink: 0 } }), editing ? /* @__PURE__ */ React.createElement(
        Input,
        {
          value: editPoolText,
          onChange: (e) => setEditPoolText(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter") saveEditPool(p.id);
            if (e.key === "Escape") setEditingPoolId(null);
          },
          autoFocus: true,
          style: { flex: 1, fontSize: 14 }
        }
      ) : /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: COLORS.ink, lineHeight: 1.4 } }, p.text)), !editing && /* @__PURE__ */ React.createElement("div", { style: { marginLeft: 32 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => togglePoolStepsExpanded(p.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5, padding: "2px 0" } }, (p.steps || []).length > 0 ? `${expandedPoolSteps[p.id] ? "\u25BE" : "\u25B8"} steps (${(p.steps || []).filter((s) => s.done).length}/${p.steps.length})` : `${expandedPoolSteps[p.id] ? "\u25BE" : "\u25B8"} add steps`), expandedPoolSteps[p.id] && /* @__PURE__ */ React.createElement("div", { style: { paddingLeft: 4 } }, (p.steps || []).map((s, si) => {
        const pSteps = p.steps || [];
        const stepEditing = editingPoolStepId === s.id;
        return /* @__PURE__ */ React.createElement("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 6, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => movePoolStep(p.id, s.id, -1), disabled: si === 0, style: { background: "none", border: "none", color: si === 0 ? COLORS.line : COLORS.inkSoft, cursor: si === 0 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => movePoolStep(p.id, s.id, 1), disabled: si === pSteps.length - 1, style: { background: "none", border: "none", color: si === pSteps.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: si === pSteps.length - 1 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: s.done, onChange: () => togglePoolStepDone(p.id, s.id), style: { accentColor: COLORS.clay, width: 14, height: 14, flexShrink: 0 } }), stepEditing ? /* @__PURE__ */ React.createElement(
          Input,
          {
            value: editPoolStepText,
            onChange: (e) => setEditPoolStepText(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") saveEditPoolStep(p.id, s.id);
              if (e.key === "Escape") setEditingPoolStepId(null);
            },
            autoFocus: true,
            style: { flex: 1, fontSize: 12.5 }
          }
        ) : /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, color: s.done ? COLORS.inkSoft : COLORS.ink, textDecoration: s.done ? "line-through" : "none" } }, s.text), stepEditing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditPoolStep(p.id, s.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingPoolStepId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 11 } }, "cancel")) : /* @__PURE__ */ React.createElement("button", { onClick: () => startEditPoolStep(s), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removePoolStep(p.id, s.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 11 } }, "\u2715"));
      }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 4 } }, /* @__PURE__ */ React.createElement(
        Input,
        {
          placeholder: "Add a step",
          value: newPoolStepText[p.id] || "",
          onChange: (e) => setNewPoolStepText({ ...newPoolStepText, [p.id]: e.target.value }),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              addPoolStep(p.id, newPoolStepText[p.id] || "");
              setNewPoolStepText({ ...newPoolStepText, [p.id]: "" });
            }
          },
          style: { flex: 1, fontSize: 12.5 }
        }
      ), /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: () => {
            addPoolStep(p.id, newPoolStepText[p.id] || "");
            setNewPoolStepText({ ...newPoolStepText, [p.id]: "" });
          },
          style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 600 }
        },
        "add"
      )))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12, marginTop: 6, marginLeft: 32, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Select, { value: categoryOf(p), onChange: (e) => moveItem(p.id, e.target.value), style: { fontSize: 11.5, padding: "3px 6px" } }, /* @__PURE__ */ React.createElement("option", { value: "other" }, "Uncategorised"), POOL_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.key, value: c.key }, c.label))), i > 0 && /* @__PURE__ */ React.createElement("button", { onClick: () => movePoolItemToTop(p.id), title: "Move to top", style: { background: "none", border: "none", color: COLORS.clay, cursor: "pointer", fontSize: 11 } }, "top"), editing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditPool(p.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingPoolId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")) : /* @__PURE__ */ React.createElement("button", { onClick: () => startEditPool(p), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removePoolItem(p.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715")));
    });
    const addRecurringTask = () => {
      if (!newRecurringText.trim()) return;
      const t = { id: "rt-" + Date.now(), text: newRecurringText.trim(), frequency: newRecurringFrequency };
      if (newRecurringFrequency === "daily") {
        t.startDate = newRecurringStartDate || todayISO();
      } else if (newRecurringFrequency === "weekly") {
        t.dayOfWeek = parseInt(newRecurringDayOfWeek, 10);
      } else if (newRecurringFrequency === "monthly") {
        t.dayOfMonth = Math.min(31, Math.max(1, parseInt(newRecurringDayOfMonth, 10) || 1));
      } else if (newRecurringFrequency === "interval-days") {
        t.intervalDays = Math.max(1, parseInt(newRecurringIntervalDays, 10) || 1);
        t.anchorDate = newRecurringAnchorDate;
      } else if (newRecurringFrequency === "interval-months") {
        t.intervalMonths = Math.max(1, parseInt(newRecurringIntervalMonths, 10) || 1);
        t.anchorDate = newRecurringAnchorDate;
        t.dayOfMonth = parseInt(newRecurringAnchorDate.slice(8, 10), 10);
      }
      if (newRecurringEndDate) t.endDate = newRecurringEndDate;
      setRecurringTasks([...recurringTasks, t]);
      setNewRecurringText("");
      setNewRecurringEndDate("");
    };
    const removeRecurringTask = (id) => setRecurringTasks(recurringTasks.filter((t) => t.id !== id));
    const startEditRecurring = (t) => {
      setEditingRecurringId(t.id);
      setNewRecurringText(t.text);
      setNewRecurringFrequency(t.frequency);
      if (t.frequency === "daily") setNewRecurringStartDate(t.startDate || todayISO());
      if (t.frequency === "weekly") setNewRecurringDayOfWeek(String(t.dayOfWeek));
      if (t.frequency === "monthly") setNewRecurringDayOfMonth(String(t.dayOfMonth));
      if (t.frequency === "interval-days") {
        setNewRecurringIntervalDays(String(t.intervalDays));
        setNewRecurringAnchorDate(t.anchorDate);
      }
      if (t.frequency === "interval-months") {
        setNewRecurringIntervalMonths(String(t.intervalMonths));
        setNewRecurringAnchorDate(t.anchorDate);
      }
      setNewRecurringEndDate(t.endDate || "");
    };
    const cancelEditRecurring = () => {
      setEditingRecurringId(null);
      setNewRecurringText("");
      setNewRecurringEndDate("");
    };
    const saveEditRecurring = () => {
      if (!newRecurringText.trim()) return;
      const t = { id: editingRecurringId, text: newRecurringText.trim(), frequency: newRecurringFrequency };
      if (newRecurringFrequency === "daily") {
        t.startDate = newRecurringStartDate || todayISO();
      } else if (newRecurringFrequency === "weekly") {
        t.dayOfWeek = parseInt(newRecurringDayOfWeek, 10);
      } else if (newRecurringFrequency === "monthly") {
        t.dayOfMonth = Math.min(31, Math.max(1, parseInt(newRecurringDayOfMonth, 10) || 1));
      } else if (newRecurringFrequency === "interval-days") {
        t.intervalDays = Math.max(1, parseInt(newRecurringIntervalDays, 10) || 1);
        t.anchorDate = newRecurringAnchorDate;
      } else if (newRecurringFrequency === "interval-months") {
        t.intervalMonths = Math.max(1, parseInt(newRecurringIntervalMonths, 10) || 1);
        t.anchorDate = newRecurringAnchorDate;
        t.dayOfMonth = parseInt(newRecurringAnchorDate.slice(8, 10), 10);
      }
      if (newRecurringEndDate) t.endDate = newRecurringEndDate;
      setRecurringTasks(recurringTasks.map((rt) => rt.id === editingRecurringId ? t : rt));
      cancelEditRecurring();
    };
    const [focusHistoryOpen, setFocusHistoryOpen] = useState(null);
    const [collapsedSections, setCollapsedSections] = useState({});
    const isCollapsed = (key) => collapsedSections[key] !== false;
    const toggleSection = (key) => setCollapsedSections({ ...collapsedSections, [key]: !isCollapsed(key) });
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Searches completed to-dos, weekly pool tasks, and recurring tasks \u2014 not calendar entries, since those don't keep a history (every sync replaces them with what's current)." }, "When did I last..."), /* @__PURE__ */ React.createElement(
      Input,
      {
        value: historySearch,
        onChange: (e) => setHistorySearch(e.target.value),
        placeholder: "e.g. rug clean",
        style: { width: "100%", marginBottom: 8 }
      }
    ), historySearch.trim() && (historyResults.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "No completed matches found.") : /* @__PURE__ */ React.createElement("div", null, historyResults.map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 8, padding: "5px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: COLORS.ink } }, r.text), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft, flexShrink: 0 } }, fmtDate(r.date), " \xB7 ", r.type)))))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Focus"), focusItems.map((f, i) => {
      const historyOpen = focusHistoryOpen === f.id;
      const editing = editingFocusId === f.id;
      const streak = computeFocusStreak(today, f.id, focusDone);
      const heatmap = focusHeatmapDays(today, f.id, focusDone, 35);
      return /* @__PURE__ */ React.createElement("div", { key: f.id, style: { padding: "6px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: editing ? "flex-start" : "center", gap: 8, flexWrap: editing ? "wrap" : "nowrap" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveFocusItem(f.id, -1), disabled: i === 0, style: { background: "none", border: "none", color: i === 0 ? COLORS.line : COLORS.inkSoft, cursor: i === 0 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveFocusItem(f.id, 1), disabled: i === focusItems.length - 1, style: { background: "none", border: "none", color: i === focusItems.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: i === focusItems.length - 1 ? "default" : "pointer", fontSize: 11, lineHeight: 1, padding: "0 4px" } }, "\u25BC")), editing ? /* @__PURE__ */ React.createElement(
        "textarea",
        {
          value: editFocusText,
          onChange: (e) => setEditFocusText(e.target.value),
          onKeyDown: (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              saveEditFocus(f.id);
            }
            if (e.key === "Escape") setEditingFocusId(null);
          },
          autoFocus: true,
          rows: 2,
          style: { flex: "1 1 100%", fontSize: 14, fontFamily: "inherit", padding: "6px 8px", borderRadius: 6, border: `1px solid ${COLORS.line}`, resize: "vertical", boxSizing: "border-box" }
        }
      ) : /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 14, color: COLORS.ink } }, f.text), streak > 1 && !editing && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.clay, fontWeight: 700 } }, "\u{1F525} ", streak), editing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditFocus(f.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingFocusId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 12 } }, "cancel")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => startEditFocus(f), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => setFocusHistoryOpen(historyOpen ? null : f.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5 } }, historyOpen ? "hide" : "history"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeFocusItem(f.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"))), historyOpen && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, paddingLeft: 24 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: COLORS.inkSoft, marginBottom: 4 } }, "Last 35 days"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 3, maxWidth: 220 } }, heatmap.map((h) => /* @__PURE__ */ React.createElement(
        "div",
        {
          key: h.date,
          title: `${fmtDate(h.date)}${h.done ? " \u2014 done" : ""}`,
          style: { width: "100%", aspectRatio: "1", borderRadius: 3, background: h.done ? COLORS.clay : COLORS.line }
        }
      )))), /* @__PURE__ */ React.createElement("div", { style: { marginLeft: 24, marginTop: 4 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => toggleStepsExpanded(f.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11.5, padding: "2px 0" } }, (f.steps || []).length > 0 ? `${expandedSteps[f.id] ? "\u25BE" : "\u25B8"} steps (${(f.steps || []).filter((s) => s.done).length}/${f.steps.length})` : `${expandedSteps[f.id] ? "\u25BE" : "\u25B8"} add steps`), expandedSteps[f.id] && /* @__PURE__ */ React.createElement("div", { style: { paddingLeft: 4 } }, (f.steps || []).map((s, si) => {
        const fSteps = f.steps || [];
        const stepEditing = editingFocusStepId === s.id;
        return /* @__PURE__ */ React.createElement("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 6, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("button", { onClick: () => moveFocusStep(f.id, s.id, -1), disabled: si === 0, style: { background: "none", border: "none", color: si === 0 ? COLORS.line : COLORS.inkSoft, cursor: si === 0 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => moveFocusStep(f.id, s.id, 1), disabled: si === fSteps.length - 1, style: { background: "none", border: "none", color: si === fSteps.length - 1 ? COLORS.line : COLORS.inkSoft, cursor: si === fSteps.length - 1 ? "default" : "pointer", fontSize: 10, lineHeight: 1, padding: "0 3px" } }, "\u25BC")), /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: s.done, onChange: () => toggleFocusStepDone(f.id, s.id), style: { accentColor: COLORS.clay, width: 14, height: 14, flexShrink: 0 } }), stepEditing ? /* @__PURE__ */ React.createElement(
          Input,
          {
            value: editFocusStepText,
            onChange: (e) => setEditFocusStepText(e.target.value),
            onKeyDown: (e) => {
              if (e.key === "Enter") saveEditFocusStep(f.id, s.id);
              if (e.key === "Escape") setEditingFocusStepId(null);
            },
            autoFocus: true,
            style: { flex: 1, fontSize: 12.5 }
          }
        ) : /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, color: s.done ? COLORS.inkSoft : COLORS.ink, textDecoration: s.done ? "line-through" : "none" } }, s.text), stepEditing ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { onClick: () => saveEditFocusStep(f.id, s.id), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11, fontWeight: 700 } }, "save"), /* @__PURE__ */ React.createElement("button", { onClick: () => setEditingFocusStepId(null), style: { background: "none", border: "none", color: COLORS.inkSoft, cursor: "pointer", fontSize: 11 } }, "cancel")) : /* @__PURE__ */ React.createElement("button", { onClick: () => startEditFocusStep(s), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 11 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeFocusStep(f.id, s.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 11 } }, "\u2715"));
      }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 4 } }, /* @__PURE__ */ React.createElement(
        Input,
        {
          placeholder: "Add a step",
          value: newFocusStepText[f.id] || "",
          onChange: (e) => setNewFocusStepText({ ...newFocusStepText, [f.id]: e.target.value }),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              addFocusStep(f.id, newFocusStepText[f.id] || "");
              setNewFocusStepText({ ...newFocusStepText, [f.id]: "" });
            }
          },
          style: { flex: 1, fontSize: 12.5 }
        }
      ), /* @__PURE__ */ React.createElement(
        "button",
        {
          onClick: () => {
            addFocusStep(f.id, newFocusStepText[f.id] || "");
            setNewFocusStepText({ ...newFocusStepText, [f.id]: "" });
          },
          style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12, fontWeight: 600 }
        },
        "add"
      )))));
    }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 10 } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "e.g. Less screen time", value: newFocusText, onChange: (e) => setNewFocusText(e.target.value), onKeyDown: (e) => {
      if (e.key === "Enter") addFocusItem();
    }, style: { flex: 1 } }), /* @__PURE__ */ React.createElement(Btn, { onClick: addFocusItem }, "Add"))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Weekly task pool"), picksToday.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: COLORS.inkSoft, marginBottom: 10 } }, picksToday.length, " picked for today \u2014 see them on Glance."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { placeholder: "Add a recurring/ongoing task", value: poolText, onChange: (e) => setPoolText(e.target.value), style: { flex: 1, minWidth: 140 } }), /* @__PURE__ */ React.createElement(Select, { value: poolCategory, onChange: (e) => setPoolCategory(e.target.value) }, POOL_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.key, value: c.key }, c.label))), /* @__PURE__ */ React.createElement(Btn, { onClick: addPoolItem }, "Add")), POOL_CATEGORIES.map((c) => {
      const items = weeklyPool.filter((p) => categoryOf(p) === c.key && !picksToday.includes(p.id));
      const key = "pool-" + c.key;
      return /* @__PURE__ */ React.createElement("div", { key: c.key, style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed(key), onToggle: () => toggleSection(key) }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS[c.color] } }, c.label), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginLeft: 6 } }, "(", items.length, ")"), ((poolNotes || {})[c.key] || "").trim() && /* @__PURE__ */ React.createElement("span", { title: "Has notes", style: { fontSize: 11.5, marginLeft: 6 } }, "\u{1F4DD}")), !isCollapsed(key) && /* @__PURE__ */ React.createElement(React.Fragment, null, items.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, paddingTop: 6, paddingBottom: 4 } }, "Nothing here.") : /* @__PURE__ */ React.createElement("div", { style: { paddingTop: 4 } }, renderPoolGroup(items)), /* @__PURE__ */ React.createElement(PoolNotes, { value: (poolNotes || {})[c.key], onChange: (v) => setPoolNotes({ ...poolNotes || {}, [c.key]: v }) })));
    }), weeklyPool.filter((p) => categoryOf(p) === "other" && !picksToday.includes(p.id)).length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("pool-other"), onToggle: () => toggleSection("pool-other") }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, fontWeight: 700, color: COLORS.inkSoft } }, "Uncategorised"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginLeft: 6 } }, "(", weeklyPool.filter((p) => categoryOf(p) === "other" && !picksToday.includes(p.id)).length, ")")), !isCollapsed("pool-other") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { paddingTop: 4 } }, renderPoolGroup(weeklyPool.filter((p) => categoryOf(p) === "other" && !picksToday.includes(p.id)))), /* @__PURE__ */ React.createElement(PoolNotes, { value: (poolNotes || {}).other, onChange: (v) => setPoolNotes({ ...poolNotes || {}, other: v }) })))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("recurring"), onToggle: () => toggleSection("recurring") }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Recurring tasks")), !isCollapsed("recurring") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Input, { placeholder: "What's the task?", value: newRecurringText, onChange: (e) => setNewRecurringText(e.target.value), style: { width: "100%", marginBottom: 8 } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement(Select, { value: newRecurringFrequency, onChange: (e) => setNewRecurringFrequency(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "daily" }, "Every day"), /* @__PURE__ */ React.createElement("option", { value: "weekly" }, "Every week"), /* @__PURE__ */ React.createElement("option", { value: "monthly" }, "Every month"), /* @__PURE__ */ React.createElement("option", { value: "interval-days" }, "Every N days"), /* @__PURE__ */ React.createElement("option", { value: "interval-months" }, "Every N months")), newRecurringFrequency === "daily" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: newRecurringStartDate, onChange: (e) => setNewRecurringStartDate(e.target.value) })), newRecurringFrequency === "weekly" && /* @__PURE__ */ React.createElement(Select, { value: newRecurringDayOfWeek, onChange: (e) => setNewRecurringDayOfWeek(e.target.value) }, WEEKDAY_NAMES.map((name, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, name))), newRecurringFrequency === "monthly" && /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", max: "31", placeholder: "Day of month", value: newRecurringDayOfMonth, onChange: (e) => setNewRecurringDayOfMonth(e.target.value), style: { width: 130 } }), newRecurringFrequency === "interval-days" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", placeholder: "Every N days", value: newRecurringIntervalDays, onChange: (e) => setNewRecurringIntervalDays(e.target.value), style: { width: 130 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: newRecurringAnchorDate, onChange: (e) => setNewRecurringAnchorDate(e.target.value) })), newRecurringFrequency === "interval-months" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Input, { type: "number", min: "1", placeholder: "Every N months", value: newRecurringIntervalMonths, onChange: (e) => setNewRecurringIntervalMonths(e.target.value), style: { width: 130 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "starting"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: newRecurringAnchorDate, onChange: (e) => setNewRecurringAnchorDate(e.target.value) }))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, "Ends (optional \u2014 leave blank to repeat indefinitely)"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: newRecurringEndDate, onChange: (e) => setNewRecurringEndDate(e.target.value) }), editingRecurringId ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Btn, { onClick: saveEditRecurring }, "Save changes"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: cancelEditRecurring }, "Cancel")) : /* @__PURE__ */ React.createElement(Btn, { onClick: addRecurringTask }, "Add")), recurringTasks.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft } }, "Nothing set up yet.") : recurringTasks.map((t) => {
      const editing = editingRecurringId === t.id;
      return /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: `1px solid ${COLORS.line}`, flexWrap: "wrap", background: editing ? COLORS.claySoft : "transparent" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 140 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink } }, t.text), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, editing ? "Editing above \u2191" : describeRecurrence(t))), !editing && /* @__PURE__ */ React.createElement("button", { onClick: () => startEditRecurring(t), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12 } }, "edit"), /* @__PURE__ */ React.createElement("button", { onClick: () => removeRecurringTask(t.id), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"));
    }))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, "Add a dated to-do"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Input, { type: "date", value: date, onChange: (e) => setDate(e.target.value) }), /* @__PURE__ */ React.createElement(Input, { placeholder: "What needs doing", value: text, onChange: (e) => setText(e.target.value), style: { flex: 1, minWidth: 140 } }), /* @__PURE__ */ React.createElement(Btn, { onClick: add }, "Add"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: addForTomorrow, disabled: !text }, "+ Tomorrow"))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("calendar"), onToggle: () => toggleSection("calendar") }, /* @__PURE__ */ React.createElement(SectionTitle, null, "Calendar")), !isCollapsed("calendar") && (upcoming.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, color: COLORS.inkSoft } }, "No synced calendar appointments yet.") : upcoming.map((t) => /* @__PURE__ */ React.createElement("div", { key: t.id, style: { padding: "8px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, color: COLORS.slate } }, fmtDate(t.date)), /* @__PURE__ */ React.createElement("span", { style: { color: COLORS.ink } }, " \u2014 ", t.text))))));
  }
  function CollapsibleSchedule({ children }) {
    const [open, setOpen] = useState(() => {
      try {
        return window.localStorage.getItem("lt-schedule-open") === "1";
      } catch (e) {
        return false;
      }
    });
    const toggle = () => {
      const next = !open;
      setOpen(next);
      try {
        window.localStorage.setItem("lt-schedule-open", next ? "1" : "0");
      } catch (e) {
      }
    };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: !open, onToggle: toggle }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: open ? "Plan your day by the hour, then mark what actually happened." : "Planned vs actual, by the hour. Tap to open." }, "Schedule"))), open && children);
  }
  function ScheduleSection({ viewDate, timeScheduleSettings, setTimeScheduleSettings, morningTemplate, setMorningTemplate, eveningTemplate, setEveningTemplate, timeSchedules, setTimeSchedules, todos, weeklyPool, recurringTasks, recurringDone }) {
    const dayEntry = timeSchedules[viewDate] || {};
    const hourMarks = generateHourMarks(timeScheduleSettings.dayStart, timeScheduleSettings.dayEnd);
    const calendarBlocks = calendarEventsForDate(viewDate, todos);
    const hourSplits = {};
    hourMarks.forEach((h) => {
      hourSplits[h] = computeHourSplit(h, dayEntry, morningTemplate, eveningTemplate, calendarBlocks);
    });
    const slots = hourMarks.flatMap((h) => getSlotsForHour(h, hourSplits[h]));
    const plannedMap = getEffectivePlanned(dayEntry, morningTemplate, eveningTemplate, calendarBlocks);
    const actualMap = dayEntry.actual || {};
    const taskOptions = [
      ...(todos || []).filter((t) => t.date === viewDate && t.source !== "calendar" && t.source !== "calendar-live" && t.source !== "retreat").map((t) => ({ id: "todo-" + t.id, text: t.text, groupLabel: "To-do list" })),
      ...(weeklyPool || []).map((p) => ({ id: "pool-" + p.id, text: p.text, groupLabel: poolCategoryLabel(p) })),
      ...dueRecurringTasksForDate(viewDate, recurringTasks, recurringDone).map((r) => ({ id: "recur-" + r.id, text: r.text, groupLabel: "Recurring tasks" }))
    ];
    const setBlock = (which, time, patch) => {
      const key = which === "planned" ? "planned" : "actual";
      const currentMap = which === "planned" ? plannedMap : actualMap;
      const nextMap = { ...currentMap, [time]: { ...currentMap[time] || {}, ...patch } };
      setTimeSchedules({ ...timeSchedules, [viewDate]: { ...dayEntry, [key]: nextMap } });
    };
    const setHourSplit = (hourMark, newSplit) => {
      const oldSlots = getSlotsForHour(hourMark, hourSplits[hourMark]);
      const newSlots = getSlotsForHour(hourMark, newSplit);
      const consolidate = (map) => {
        if (newSlots.length >= oldSlots.length) return map;
        const carry = oldSlots.map((s) => map[s]).find((b) => b && b.category);
        const next = { ...map };
        oldSlots.forEach((s) => delete next[s]);
        if (carry) next[newSlots[0]] = carry;
        return next;
      };
      const nextPlanned = consolidate(dayEntry.planned || {});
      const nextActual = consolidate(dayEntry.actual || {});
      setTimeSchedules({
        ...timeSchedules,
        [viewDate]: { ...dayEntry, planned: nextPlanned, actual: nextActual, hourSplits: { ...dayEntry.hourSplits || {}, [hourMark]: newSplit } }
      });
    };
    const markActualAsPlanned = (time) => {
      const planned = plannedMap[time];
      if (!planned) return;
      setBlock("actual", time, { category: planned.category, label: planned.label || "" });
    };
    const clearActual = (time) => setBlock("actual", time, { category: null, label: "" });
    const extendBlock = (which, time) => {
      const idx = slots.indexOf(time);
      if (idx === -1 || idx === slots.length - 1) return;
      const nextTime = slots[idx + 1];
      const currentMap = which === "planned" ? plannedMap : actualMap;
      const block = currentMap[time];
      if (!block) return;
      setBlock(which, nextTime, { category: block.category, label: block.label || "" });
    };
    const setNotes = (text) => setTimeSchedules({ ...timeSchedules, [viewDate]: { ...dayEntry, notes: text } });
    const [copyMsg, setCopyMsg] = useState("");
    const copySummary = async () => {
      const text = generateScheduleSummaryText(viewDate, plannedMap, actualMap, dayEntry.notes, slots);
      try {
        await navigator.clipboard.writeText(text);
        setCopyMsg("Copied \u2014 paste it into a chat with Claude whenever you want a look at it.");
      } catch (e) {
        setCopyMsg("Couldn't copy automatically \u2014 long-press the text area below to copy manually.");
      }
    };
    const [collapsedSections, setCollapsedSections] = useState({});
    const isCollapsed = (key) => collapsedSections[key] !== false;
    const toggleSection = (key) => setCollapsedSections({ ...collapsedSections, [key]: !isCollapsed(key) });
    const [openHourControl, setOpenHourControl] = useState(null);
    const splitLabel = (n) => n === 1 ? "1 hr" : n === 2 ? "30 min" : "15 min";
    const [newTemplateTime, setNewTemplateTime] = useState({ morning: "06:30", evening: "18:00" });
    const [newTemplateCategory, setNewTemplateCategory] = useState({ morning: "dogs", evening: "dogs" });
    const [newTemplateLabel, setNewTemplateLabel] = useState({ morning: "", evening: "" });
    const addTemplateBlock = (which) => {
      const setFn = which === "morning" ? setMorningTemplate : setEveningTemplate;
      const list = which === "morning" ? morningTemplate : eveningTemplate;
      const time = newTemplateTime[which];
      const category = newTemplateCategory[which];
      const label = newTemplateLabel[which];
      const next = [...list.filter((t) => t.time !== time), { time, category, label }].sort((a, b) => a.time.localeCompare(b.time));
      setFn(next);
      setNewTemplateLabel({ ...newTemplateLabel, [which]: "" });
    };
    const removeTemplateBlock = (which, time) => {
      const setFn = which === "morning" ? setMorningTemplate : setEveningTemplate;
      const list = which === "morning" ? morningTemplate : eveningTemplate;
      setFn(list.filter((t) => t.time !== time));
    };
    const renderTemplateEditor = (which, list) => /* @__PURE__ */ React.createElement(React.Fragment, null, list.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.inkSoft, marginBottom: 8 } }, "No fixed blocks yet \u2014 add the parts of your ", which, " that are basically always the same.") : list.map((t) => {
      const cat = timeBlockCategoryOf(t.category);
      return /* @__PURE__ */ React.createElement("div", { key: t.time, style: { display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderBottom: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft, width: 48, flexShrink: 0 } }, t.time), /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 5, background: cat ? cat.color : COLORS.inkSoft, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13.5, color: COLORS.ink } }, t.label || (cat ? cat.label : t.category)), /* @__PURE__ */ React.createElement("button", { onClick: () => removeTemplateBlock(which, t.time), style: { background: "none", border: "none", color: COLORS.danger, cursor: "pointer", fontSize: 12 } }, "\u2715"));
    }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", alignItems: "center" } }, /* @__PURE__ */ React.createElement(Input, { type: "time", value: newTemplateTime[which], onChange: (e) => setNewTemplateTime({ ...newTemplateTime, [which]: e.target.value }), style: { width: 100 } }), /* @__PURE__ */ React.createElement(Select, { value: newTemplateCategory[which], onChange: (e) => setNewTemplateCategory({ ...newTemplateCategory, [which]: e.target.value }) }, TIME_BLOCK_CATEGORIES.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.key, value: c.key }, c.label))), /* @__PURE__ */ React.createElement(Input, { placeholder: "Label (optional)", value: newTemplateLabel[which], onChange: (e) => setNewTemplateLabel({ ...newTemplateLabel, [which]: e.target.value }), style: { flex: 1, minWidth: 120 } }), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => addTemplateBlock(which) }, "Add")));
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, null, fmtDate(viewDate)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", fontSize: 11, color: COLORS.inkSoft, fontWeight: 700, marginBottom: 6, paddingLeft: 56 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 4 } }, "Planned"), /* @__PURE__ */ React.createElement("div", { style: { flex: 6 } }, "Actual")), hourMarks.map((hourMark) => {
      const split = hourSplits[hourMark];
      const hourSlots = getSlotsForHour(hourMark, split);
      return /* @__PURE__ */ React.createElement("div", { key: hourMark }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, padding: "2px 6px", marginTop: 2 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color: COLORS.inkSoft, width: 48, flexShrink: 0 } }, hourMark), openHourControl === hourMark ? /* @__PURE__ */ React.createElement(
        Select,
        {
          value: split,
          onChange: (e) => {
            setHourSplit(hourMark, parseInt(e.target.value, 10));
            setOpenHourControl(null);
          },
          onBlur: () => setOpenHourControl(null),
          autoFocus: true,
          style: { fontSize: 10, padding: "1px 4px" }
        },
        /* @__PURE__ */ React.createElement("option", { value: 1 }, "1 hr"),
        /* @__PURE__ */ React.createElement("option", { value: 2 }, "30 min"),
        /* @__PURE__ */ React.createElement("option", { value: 4 }, "15 min")
      ) : /* @__PURE__ */ React.createElement("button", { onClick: () => setOpenHourControl(hourMark), style: { background: "none", border: "none", color: COLORS.inkSoft, fontSize: 10, cursor: "pointer", padding: 0 } }, splitLabel(split), " \u270E")), hourSlots.map((t) => {
        const planned = plannedMap[t];
        const actual = actualMap[t];
        const plannedCat = planned ? timeBlockCategoryOf(planned.category) : null;
        const actualCat = actual ? timeBlockCategoryOf(actual.category) : null;
        const bothSet = !!(planned && planned.category && actual && actual.category);
        const isMatch = bothSet && blocksMatch(planned, actual);
        const isMismatch = bothSet && !isMatch;
        const rowBg = isMatch ? "#A9D6A9" : isMismatch ? "#F0A99E" : "transparent";
        return /* @__PURE__ */ React.createElement("div", { key: t, style: { display: "flex", alignItems: "center", gap: 3, padding: "3px 4px", borderBottom: `1px solid ${COLORS.line}`, background: rowBg, borderRadius: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, color: COLORS.inkSoft, width: 36, flexShrink: 0 } }, split === 1 ? "" : t), /* @__PURE__ */ React.createElement("div", { style: { flex: 3, minWidth: 0 } }, /* @__PURE__ */ React.createElement(
          BlockPicker,
          {
            value: planned,
            onSelect: (patch) => setBlock("planned", t, patch),
            taskOptions,
            colorHex: plannedCat ? plannedCat.color : null,
            placeholder: "\u2014"
          }
        )), planned && planned.category && /* @__PURE__ */ React.createElement("button", { onClick: () => extendBlock("planned", t), title: "Copy planned into the next slot", style: { background: COLORS.line, border: "none", borderRadius: 6, color: COLORS.ink, cursor: "pointer", fontSize: 13, fontWeight: 900, padding: "6px 7px", lineHeight: 1, flexShrink: 0 } }, "\u2193"), /* @__PURE__ */ React.createElement("div", { style: { flex: 3, minWidth: 0 } }, /* @__PURE__ */ React.createElement(
          BlockPicker,
          {
            value: actual,
            onSelect: (patch) => setBlock("actual", t, patch),
            taskOptions,
            colorHex: actualCat ? actualCat.color : null,
            placeholder: "What did you do?"
          }
        )), actual && actual.category && /* @__PURE__ */ React.createElement("button", { onClick: () => extendBlock("actual", t), title: "Copy actual into the next slot", style: { background: COLORS.line, border: "none", borderRadius: 6, color: COLORS.ink, cursor: "pointer", fontSize: 13, fontWeight: 900, padding: "6px 7px", lineHeight: 1, flexShrink: 0 } }, "\u2193"), /* @__PURE__ */ React.createElement("button", { onClick: () => markActualAsPlanned(t), disabled: !planned, title: "Did as planned", style: { background: planned ? COLORS.greenSoft : "none", border: "none", borderRadius: 6, color: planned ? COLORS.green : COLORS.line, cursor: planned ? "pointer" : "default", fontSize: 18, fontWeight: 900, padding: "6px 9px", lineHeight: 1, flexShrink: 0 } }, "\u2713"), /* @__PURE__ */ React.createElement("button", { onClick: () => clearActual(t), title: "Didn't do this \u2014 clear it", style: { background: COLORS.claySoft, border: "none", borderRadius: 6, color: COLORS.danger, cursor: "pointer", fontSize: 15, fontWeight: 900, padding: "6px 9px", lineHeight: 1, flexShrink: 0 } }, "\u2715"));
      }));
    })), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "A planned-vs-actual time log for the day, so you can see where time is actually going rather than just what got ticked off." }, "Schedule"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "Day runs from"), /* @__PURE__ */ React.createElement(Input, { type: "time", value: timeScheduleSettings.dayStart, onChange: (e) => setTimeScheduleSettings({ ...timeScheduleSettings, dayStart: e.target.value }), style: { width: 100 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "to"), /* @__PURE__ */ React.createElement(Input, { type: "time", value: timeScheduleSettings.dayEnd, onChange: (e) => setTimeScheduleSettings({ ...timeScheduleSettings, dayEnd: e.target.value }), style: { width: 100 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.inkSoft } }, "\u2014 outside this is just Sleep."))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("morning"), onToggle: () => toggleSection("morning") }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "The fixed parts of your morning \u2014 these auto-fill into Planned on any day you haven't touched yet." }, "Morning template")), !isCollapsed("morning") && renderTemplateEditor("morning", morningTemplate)), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(CollapseHeader, { collapsed: isCollapsed("evening"), onToggle: () => toggleSection("evening") }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Same idea for the fixed parts of your evening." }, "Evening template")), !isCollapsed("evening") && renderTemplateEditor("evening", eveningTemplate)), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Why did today go the way it did \u2014 helpful to look back on later." }, "Notes"), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: dayEntry.notes || "",
        onChange: (e) => setNotes(e.target.value),
        placeholder: "What threw the day off (or kept it on track)?",
        rows: 3,
        style: { width: "100%", fontFamily: "inherit", fontSize: 14, padding: 10, borderRadius: 8, border: `1px solid ${COLORS.line}`, background: COLORS.card, color: COLORS.ink, resize: "vertical", boxSizing: "border-box" }
      }
    )), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Copies Planned, Actual, and your notes as plain text \u2014 paste it into a chat with Claude for a look at how the day actually went." }, "Share for review"), /* @__PURE__ */ React.createElement(Btn, { onClick: copySummary }, "Copy day's schedule"), copyMsg && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: COLORS.green, marginTop: 8 } }, copyMsg)));
  }
  function SettingsTab({
    holiday,
    setHoliday,
    saveError,
    savingCount,
    weightLogs,
    setWeightLogs,
    weeklyPool,
    setWeeklyPool,
    dismissedIds,
    todos,
    setTodos,
    icloudUrlInput,
    setIcloudUrlInput,
    icloudStatus,
    icloudError,
    icloudLastSync,
    saveIcloudUrl,
    syncIcloudCalendar,
    corsProxyUrlInput,
    setCorsProxyUrlInput,
    saveCorsProxyUrl,
    exportBackup,
    importBackup,
    importMessage,
    lastBackupAt,
    hiddenTabs,
    setHiddenTabs,
    setTab
  }) {
    const [renphoImporting, setRenphoImporting] = useState(false);
    const [renphoError, setRenphoError] = useState("");
    const [renphoResult, setRenphoResult] = useState("");
    const [fitbitImporting, setFitbitImporting] = useState(false);
    const [fitbitResult, setFitbitResult] = useState("");
    const [fitbitError, setFitbitError] = useState("");
    const [restoreMessage, setRestoreMessage] = useState("");
    const [holFrom, setHolFrom] = useState(todayISO());
    const [holBack, setHolBack] = useState("");
    const holActive = !!(holiday && holiday.from && (!holiday.to || todayISO() < holiday.to));
    const importFitbitWeightFiles = async (fileList) => {
      setFitbitImporting(true);
      setFitbitError("");
      setFitbitResult("");
      try {
        const allEntries = [];
        for (const file of fileList) {
          const text = await file.text();
          let parsed;
          try {
            parsed = JSON.parse(text);
          } catch {
            continue;
          }
          if (Array.isArray(parsed)) allEntries.push(...parsed);
        }
        if (allEntries.length === 0) {
          setFitbitError("No readable weight entries found in the selected files.");
          setFitbitImporting(false);
          return;
        }
        allEntries.sort((a, b) => (a.logId || 0) - (b.logId || 0));
        const byId = {};
        for (const e of allEntries) {
          if (!e.date || typeof e.weight !== "number") continue;
          const m = e.date.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);
          if (!m) continue;
          const yearNum = parseInt(m[3], 10);
          const fullYear = yearNum < 50 ? 2e3 + yearNum : 1900 + yearNum;
          const isoDate = `${fullYear}-${m[1]}-${m[2]}`;
          const entry = {
            id: `fitbit-${isoDate}`,
            date: isoDate,
            source: "fitbit",
            weight: Math.round(e.weight * 0.45359237 * 10) / 10
            // lbs -> kg
          };
          if (typeof e.fat === "number") entry.bodyFat = Math.round(e.fat * 10) / 10;
          if (typeof e.bmi === "number") entry.bmi = e.bmi;
          byId[entry.id] = entry;
        }
        const { result, newCount, enrichedCount, touchedDates } = applySourceImport(weightLogs, byId);
        if (newCount === 0 && enrichedCount === 0) {
          setFitbitResult("Nothing new to import \u2014 every date and field in these files is already in your log.");
          setFitbitImporting(false);
          return;
        }
        setWeightLogs(result);
        const dates = touchedDates.sort();
        const parts = [];
        if (newCount) parts.push(`${newCount} new day(s)`);
        if (enrichedCount) parts.push(`${enrichedCount} existing day(s) filled in`);
        setFitbitResult(`${parts.join(", ")}, spanning ${fmtDate(dates[0])} to ${fmtDate(dates[dates.length - 1])}. Nothing already recorded was changed.`);
      } catch (e) {
        setFitbitError("Something went wrong reading those files: " + (e && e.message ? e.message : String(e)));
      } finally {
        setFitbitImporting(false);
      }
    };
    const RENPHO_CSV_COLUMNS = [
      { header: "Weight(kg)", key: "weight" },
      { header: "BMI", key: "bmi" },
      { header: "Body Fat Percentage(%)", key: "bodyFat" },
      { header: "Body Fat Mass(kg)", key: "bodyFatMass" },
      { header: "Muscle Percentage(%)", key: "musclePct" },
      { header: "Muscle Mass(kg)", key: "muscleMass" },
      { header: "Skeletal Muscle Percentage(%)", key: "skeletalMusclePct" },
      { header: "Skeletal Muscle Mass(kg)", key: "skeletalMuscleMass" },
      { header: "Bone Percentage(%)", key: "bonePct" },
      { header: "Bone Mass(kg)", key: "boneMass" },
      { header: "Protein Percentage(%)", key: "proteinPct" },
      { header: "Protein Mass(kg)", key: "proteinMass" },
      { header: "Body Water Percentage(%)", key: "waterPct" },
      { header: "Body Water Mass(kg)", key: "waterMass" },
      { header: "Fat-Free Mass(kg)", key: "fatFreeMass" },
      { header: "Subcutaneous Fat(%)", key: "subcutaneousFatPct" },
      { header: "Visceral Fat", key: "visceralFat" },
      { header: "BMR(kcal)", key: "bmr" },
      { header: "Metabolic Age", key: "metabolicAge" },
      { header: "WHR (Waist-to-Hip Ratio)", key: "whr" }
    ];
    const parseCsvLine = (line) => line.split(",").map((c) => c.replace(/^\uFEFF/, "").replace(/^"|"$/g, "").trim());
    const importRenphoCsv = async (file) => {
      setRenphoImporting(true);
      setRenphoError("");
      setRenphoResult("");
      try {
        const text = await file.text();
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) throw new Error("File looks empty.");
        const header = parseCsvLine(lines[0]);
        const dateIdx = header.indexOf("Date");
        const timeIdx = header.indexOf("Time");
        if (dateIdx === -1) throw new Error("Couldn't find a 'Date' column \u2014 is this the RENPHO export CSV?");
        const colIdx = {};
        RENPHO_CSV_COLUMNS.forEach((c) => {
          colIdx[c.key] = header.indexOf(c.header);
        });
        const byId = {};
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          const isoDate = parseRenphoDate(cols[dateIdx]);
          if (!isoDate) continue;
          const time = timeIdx !== -1 ? cols[timeIdx] : "";
          const entry = { date: isoDate };
          for (const c of RENPHO_CSV_COLUMNS) {
            const idx = colIdx[c.key];
            if (idx === -1) continue;
            const raw = cols[idx];
            if (raw === void 0 || raw === "--" || raw === "") continue;
            const num = parseFloat(raw);
            if (!isNaN(num)) entry[c.key] = num;
          }
          if (entry.weight === void 0) continue;
          entry.id = `renpho-${isoDate}`;
          entry.source = "renpho";
          const existing = byId[entry.id];
          if (!existing || time && time > existing._time) {
            byId[entry.id] = { ...entry, _time: time || "" };
          }
        }
        const parsed = {};
        Object.entries(byId).forEach(([id, e]) => {
          const { _time, ...rest } = e;
          parsed[id] = rest;
        });
        if (Object.keys(parsed).length === 0) {
          setRenphoError("No usable rows found \u2014 check this is the RENPHO History export CSV.");
          return;
        }
        const { result, newCount, enrichedCount, touchedDates } = applySourceImport(weightLogs, parsed);
        if (newCount === 0 && enrichedCount === 0) {
          setRenphoResult("Nothing new \u2014 every date and field in this file is already in your log.");
          return;
        }
        setWeightLogs(result);
        const dates = touchedDates.sort();
        const parts = [];
        if (newCount) parts.push(`${newCount} new day(s)`);
        if (enrichedCount) parts.push(`${enrichedCount} existing day(s) filled in`);
        setRenphoResult(`${parts.join(", ")}, spanning ${fmtDate(dates[0])} to ${fmtDate(dates[dates.length - 1])}. Nothing already recorded was changed.`);
      } catch (e) {
        setRenphoError("Couldn't read that file: " + (e && e.message ? e.message : String(e)));
      } finally {
        setRenphoImporting(false);
      }
    };
    const staleCalendarCount = todos ? todos.filter((t) => t.source === "calendar" || t.source === "retreat").length : 0;
    const removeStaleCalendarItems = () => {
      setTodos(todos.filter((t) => t.source !== "calendar" && t.source !== "retreat"));
    };
    const restorePoolDefaults = () => {
      const existingPoolIds = new Set(weeklyPool.map((p) => p.id));
      const missingPool = EXTRA_SEED.map((e) => ({ id: e.id, text: e.text })).filter((e) => !existingPoolIds.has(e.id) && !dismissedIds.includes(e.id));
      if (missingPool.length) {
        setWeeklyPool([...weeklyPool, ...missingPool]);
        setRestoreMessage(`Restored ${missingPool.length} pool item(s) \u2014 just now`);
      } else {
        setRestoreMessage("Nothing to restore \u2014 either everything's already here, or you deliberately removed it.");
      }
    };
    const toggleTabHidden = (name) => {
      setHiddenTabs(hiddenTabs.includes(name) ? hiddenTabs.filter((t) => t !== name) : [...hiddenTabs, name]);
    };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Pauses fitness, ZIIP, skin care, cleaning and recurring tasks together. Nothing is owed or rolled over from while you are away, and the fitness and ZIIP sequences hold their place." }, "Holiday pause"), holActive ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink, marginBottom: 8 } }, "Paused from ", fmtDate(holiday.from), holiday.to ? `, back on ${fmtDate(holiday.to)}` : " until you end it", "."), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => setHoliday(null) }, "End the holiday pause now")) : /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "First day away"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: holFrom, onChange: (e) => setHolFrom(e.target.value), style: { width: 150 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: COLORS.inkSoft } }, "First day back"), /* @__PURE__ */ React.createElement(Input, { type: "date", value: holBack, onChange: (e) => setHolBack(e.target.value), style: { width: 150 } })), /* @__PURE__ */ React.createElement(Btn, { disabled: !holFrom || !holBack || holBack <= holFrom, onClick: () => {
      setHoliday({ from: holFrom, to: holBack });
      setHolBack("");
    } }, "Pause everything"))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Which build of the tracker is running, and whether your latest changes have saved. A save failure still shows a red banner on every page." }, "App status"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, color: COLORS.ink } }, "Version ", APP_VERSION), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 13, fontWeight: 600, color: saveError ? COLORS.danger : savingCount > 0 ? COLORS.clay : COLORS.green } }, saveError ? "\u26A0 A change still needs to be saved" : savingCount > 0 ? "\u23F3 Saving, wait for this to say saved before closing" : "\u2713 All changes saved")), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Fitness and Skin sit at the end of the tab bar. Untick one to hide it \u2014 you can still open it from here, and the Glance and Week tabs carry on showing both." }, "Tabs"), [["fitness", "Fitness"], ["skin", "Skin"]].map(([key, label]) => /* @__PURE__ */ React.createElement("div", { key, style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: !hiddenTabs.includes(key), onChange: () => toggleTabHidden(key), style: { accentColor: COLORS.green, width: 16, height: 16 } }), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, color: COLORS.ink } }, "Show ", label, " tab"), /* @__PURE__ */ React.createElement("button", { onClick: () => setTab(key), style: { background: "none", border: "none", color: COLORS.green, cursor: "pointer", fontSize: 12.5, fontWeight: 600 } }, "open ", label, " \u2192")))), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "A full snapshot of everything the tracker stores, downloaded as one JSON file \u2014 or bring one back in. Importing merges rather than overwrites: weight logs are filled in field-by-field like the RENPHO/Fitbit importers below, and everything else is replaced with the backup's version." }, "Backup"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(Btn, { onClick: exportBackup }, "\u2B07 Export backup"), /* @__PURE__ */ React.createElement("label", { style: { background: "none", border: `1px solid ${COLORS.line}`, borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, color: COLORS.ink, cursor: "pointer", fontFamily: "inherit" } }, "\u2B06 Import backup", /* @__PURE__ */ React.createElement("input", { type: "file", accept: "application/json", style: { display: "none" }, onChange: (e) => {
      if (e.target.files[0]) importBackup(e.target.files[0]);
    } })), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: COLORS.inkSoft } }, backupAgoLabel(lastBackupAt))), importMessage && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.green, fontWeight: 600 } }, importMessage)), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "RENPHO app \u2192 Trends \u2192 History icon \u2192 Select Data \u2192 Select all \u2192 export as CSV. This is real text data, unlike RENPHO's PDF/JPEG report shares \u2014 much more reliable. Adds new days, and fills in any blank fields on existing days (e.g. adding RENPHO's muscle/bone/protein/water detail to a day that only has a Fitbit weight) \u2014 it never changes a value that's already there." }, "Import RENPHO CSV history"), /* @__PURE__ */ React.createElement("label", { style: { display: "inline-block", background: COLORS.green, color: "#fff", borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, cursor: "pointer" } }, renphoImporting ? "Importing\u2026" : "Choose RENPHO CSV", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "file",
        accept: ".csv,text/csv",
        style: { display: "none" },
        disabled: renphoImporting,
        onChange: (e) => {
          if (e.target.files[0]) importRenphoCsv(e.target.files[0]);
        }
      }
    )), renphoError && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.danger } }, renphoError), renphoResult && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.green, fontWeight: 600 } }, "\u2713 ", renphoResult)), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Select every weight-*.json file from your Google Takeout export (Google Health \u2192 Global Export Data) at once \u2014 hold Ctrl/Cmd while clicking to select many. Fitbit stores weight in pounds; this converts to kg automatically. Only fills in dates you don't already have \u2014 your existing entries are never overwritten." }, "Import Fitbit weight history"), /* @__PURE__ */ React.createElement("label", { style: { display: "inline-block", background: COLORS.green, color: "#fff", borderRadius: 8, padding: "8px 14px", fontSize: 13.5, fontWeight: 600, cursor: "pointer" } }, fitbitImporting ? "Importing\u2026" : "Choose weight-*.json files", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "file",
        accept: "application/json",
        multiple: true,
        style: { display: "none" },
        disabled: fitbitImporting,
        onChange: (e) => {
          if (e.target.files.length) importFitbitWeightFiles(Array.from(e.target.files));
        }
      }
    )), fitbitError && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.danger } }, fitbitError), fitbitResult && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, fontSize: 13, color: COLORS.green, fontWeight: 600 } }, "\u2713 ", fitbitResult)), /* @__PURE__ */ React.createElement(Card, null, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Paste the public read-only link from iPhone Calendar \u2192 Calendars \u2192 (i) next to your calendar \u2192 Share Link. Anyone with this exact link can view it, so keep it private." }, "iCloud Calendar"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: "webcal://p...-caldav.icloud.com/published/2/...",
        value: icloudUrlInput,
        onChange: (e) => setIcloudUrlInput(e.target.value),
        style: { flex: 1, minWidth: 220 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { onClick: saveIcloudUrl, disabled: icloudStatus === "syncing" }, icloudStatus === "syncing" ? "Syncing\u2026" : "Save & Sync"), icloudUrlInput && /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: () => syncIcloudCalendar(icloudUrlInput), disabled: icloudStatus === "syncing" }, "Sync now")), icloudStatus === "connected" && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: COLORS.green } }, "\u2713 Connected"), icloudLastSync && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 11.5, color: COLORS.inkSoft } }, "Last synced: ", new Date(icloudLastSync).toLocaleString()), icloudError && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6, fontSize: 12.5, color: COLORS.danger } }, icloudError), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14, paddingTop: 12, borderTop: `1px solid ${COLORS.line}` } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: COLORS.ink, marginBottom: 4 } }, "CORS proxy (required for iCloud)"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: COLORS.inkSoft, marginBottom: 8 } }, "Apple's server blocks direct browser access from this site \u2014 confirmed, not fixable in the app itself. A small proxy fetches the calendar on your behalf instead. Paste your deployed proxy URL here once it's set up."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
      Input,
      {
        placeholder: "https://your-proxy.workers.dev",
        value: corsProxyUrlInput,
        onChange: (e) => setCorsProxyUrlInput(e.target.value),
        style: { flex: 1, minWidth: 220 }
      }
    ), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: saveCorsProxyUrl }, "Save proxy URL")))), staleCalendarCount > 0 && /* @__PURE__ */ React.createElement(Card, { style: { background: COLORS.claySoft, borderColor: COLORS.gold } }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "These are duplicates of what iCloud sync now provides \u2014 safe to remove on each device separately." }, "Clean up old calendar duplicates"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: COLORS.ink, marginBottom: 8 } }, "Found ", staleCalendarCount, " leftover item", staleCalendarCount === 1 ? "" : "s", " from the old static calendar list and/or the old retreat schedule seed."), /* @__PURE__ */ React.createElement(Btn, { onClick: removeStaleCalendarItems }, "Remove ", staleCalendarCount, " old item", staleCalendarCount === 1 ? "" : "s")), /* @__PURE__ */ React.createElement(Card, { style: { background: COLORS.claySoft, borderColor: COLORS.gold } }, /* @__PURE__ */ React.createElement(SectionTitle, { sub: "Only re-adds original starter items you never touched \u2014 won't bring back anything you've deleted yourself." }, "Restore pool defaults"), /* @__PURE__ */ React.createElement(Btn, { tone: "ghost", onClick: restorePoolDefaults }, "Restore pool defaults"), restoreMessage && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, fontSize: 12.5, color: COLORS.green } }, restoreMessage)));
  }
  var rootEl = document.getElementById("root");
  var root = window.ReactDOM.createRoot(rootEl);
  root.render(React.createElement(App));
})();
