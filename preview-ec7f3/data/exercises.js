window.EXERCISE_DB = {
  exercises: [
    {
      id: "natural-breath",
      zh: "自然呼吸观察",
      tw: "自然呼吸觀察",
      en: "Natural Breath Awareness",
      type: "breathing",
      scene: { zh: "心绪纷乱、想先安静下来时", tw: "心緒紛亂、想先安靜下來時", en: "When your mind feels scattered and you want to settle first" },
      purpose: { zh: "不改变呼吸，只观察它，让注意力回到当下", tw: "不改變呼吸，只觀察它，讓注意力回到當下", en: "Observe the breath without changing it, bringing attention back to the present" },
      steps: {
        zh: ["找一个舒服的姿势坐下或躺下，肩膀放松", "轻轻闭眼，或让视线落在前方一点", "感受空气经过鼻尖的凉与暖，不刻意加深", "留意胸腹随呼吸起伏的节奏", "走神时不责备自己，轻轻把注意力带回呼吸", "结束前睁开眼，留意身体此刻的感觉"],
        tw: ["找一個舒服的姿勢坐下或躺下，肩膀放鬆", "輕輕閉眼，或讓視線落在前方一點", "感受空氣經過鼻尖的涼與暖，不刻意加深", "留意胸腹隨呼吸起伏的節奏", "走神時不責備自己，輕輕把注意力帶回呼吸", "結束前睜開眼，留意身體此刻的感覺"],
        en: ["Sit or lie down comfortably and relax your shoulders", "Close your eyes gently, or rest your gaze on one point ahead", "Feel the cool and warm air at your nostrils without deepening it", "Notice the rhythm of your chest and belly rising and falling", "When your mind wanders, don't scold yourself; gently return to the breath", "Before finishing, open your eyes and notice how your body feels now"]
      },
      minutes: 5,
      pattern: null,
      caution: { zh: "不强迫深吸气，呼吸保持自然；如头晕或胸闷，睁眼停下，恢复日常活动", tw: "不強迫深吸氣，呼吸保持自然；如頭暈或胸悶，睜眼停下，恢復日常活動", en: "Do not force deep breaths; keep breathing natural. If you feel dizzy or tight-chested, open your eyes, stop, and return to normal activity" }
    },
    {
      id: "longer-exhale",
      zh: "温和延长呼气",
      tw: "溫和延長呼氣",
      en: "Gentle Longer Exhale",
      type: "breathing",
      scene: { zh: "紧张、烦躁、难以放松时", tw: "緊張、煩躁、難以放鬆時", en: "When you feel tense, irritable, or unable to relax" },
      purpose: { zh: "让呼气略长于吸气，帮助身体慢慢松下来", tw: "讓呼氣略長於吸氣，幫助身體慢慢鬆下來", en: "Let the exhale be slightly longer than the inhale to help the body soften" },
      steps: {
        zh: ["坐稳，双脚踩地，肩颈放松", "用鼻子自然吸气，默数约4秒", "用嘴巴或鼻子缓缓呼气，默数约6秒，不必呼尽", "重复数轮，节奏以舒服为准，可自行缩短", "若感到费力，回到自然呼吸"],
        tw: ["坐穩，雙腳踩地，肩頸放鬆", "用鼻子自然吸氣，默數約4秒", "用嘴巴或鼻子緩緩呼氣，默數約6秒，不必呼盡", "重複數輪，節奏以舒服為準，可自行縮短", "若感到費力，回到自然呼吸"],
        en: ["Sit steadily with feet on the floor and shoulders relaxed", "Inhale naturally through the nose for about 4 seconds", "Exhale slowly through mouth or nose for about 6 seconds, without forcing it all out", "Repeat for several rounds, shortening the counts if that feels better", "If it feels effortful, return to natural breathing"]
      },
      minutes: 5,
      pattern: { inhale: 4, hold: 0, exhale: 6, holdAfter: 0 },
      caution: { zh: "不强迫深吸气或憋气；头晕、胸闷、手脚发麻即停，恢复自然呼吸", tw: "不強迫深吸氣或憋氣；頭暈、胸悶、手腳發麻即停，恢復自然呼吸", en: "Do not force deep inhales or hold your breath. Stop if dizzy, tight-chested, or tingling, and breathe naturally" }
    },
    {
      id: "abdominal-breathing",
      zh: "腹式呼吸",
      tw: "腹式呼吸",
      en: "Abdominal Breathing",
      type: "breathing",
      scene: { zh: "身体紧绷、呼吸浅快时", tw: "身體緊繃、呼吸淺快時", en: "When your body feels tight and breathing is shallow or fast" },
      purpose: { zh: "把注意力放在腹部起伏，让呼吸更舒展", tw: "把注意力放在腹部起伏，讓呼吸更舒展", en: "Rest attention on the belly's movement for a more spacious breath" },
      steps: {
        zh: ["一手轻放在腹部，一手放在胸口", "吸气时感受腹部轻轻鼓起，胸口少动", "呼气时腹部自然回落，不用力压", "节奏放慢，以不费力为准", "几分钟后放下双手，感受余韵"],
        tw: ["一手輕放在腹部，一手放在胸口", "吸氣時感受腹部輕輕鼓起，胸口少動", "呼氣時腹部自然回落，不用力壓", "節奏放慢，以不費力為準", "幾分鐘後放下雙手，感受餘韻"],
        en: ["Place one hand lightly on your belly and one on your chest", "As you inhale, feel the belly gently rise while the chest stays quieter", "As you exhale, let the belly fall naturally without pressing", "Slow the rhythm only as much as feels easy", "After a few minutes, lower your hands and notice the after-feeling"]
      },
      minutes: 6,
      pattern: { inhale: 4, hold: 0, exhale: 5, holdAfter: 0 },
      caution: { zh: "不要用力挺腹或深吸气；饭后不适、头晕胸闷时停下", tw: "不要用力挺腹或深吸氣；飯後不適、頭暈胸悶時停下", en: "Do not push the belly out forcefully or take forced deep breaths. Stop if uncomfortable after meals, dizzy, or tight-chested" }
    },
    {
      id: "rhythmic-breathing",
      zh: "节律呼吸",
      tw: "節律呼吸",
      en: "Rhythmic Breathing",
      type: "breathing",
      scene: { zh: "想给注意力一个稳定锚点时", tw: "想給注意力一個穩定錨點時", en: "When you want a steady anchor for attention" },
      purpose: { zh: "用均匀的吸呼节奏稳定心神", tw: "用均勻的吸呼節奏穩定心神", en: "Use an even inhale-exhale rhythm to steady the mind" },
      steps: {
        zh: ["坐直但不僵硬，下巴微收", "吸气默数4秒", "呼气默数4秒，中间不憋气", "保持数轮，数错了就重新开始", "结束时回到自然呼吸，静坐片刻"],
        tw: ["坐直但不僵硬，下巴微收", "吸氣默數4秒", "呼氣默數4秒，中間不憋氣", "保持數輪，數錯了就重新開始", "結束時回到自然呼吸，靜坐片刻"],
        en: ["Sit upright but not stiff, chin slightly tucked", "Inhale while counting to 4", "Exhale while counting to 4, without holding in between", "Continue for several rounds; if you lose count, simply restart", "Finish with natural breathing and sit quietly for a moment"]
      },
      minutes: 5,
      pattern: { inhale: 4, hold: 0, exhale: 4, holdAfter: 0 },
      caution: { zh: "计数只是参考，不舒服就缩短或停下；不强迫深吸气，头晕胸闷即停", tw: "計數只是參考，不舒服就縮短或停下；不強迫深吸氣，頭暈胸悶即停", en: "Counts are only a guide; shorten or stop if uncomfortable. Do not force deep breaths; stop if dizzy or tight-chested" }
    },
    {
      id: "box-breathing",
      zh: "箱式呼吸",
      tw: "箱式呼吸",
      en: "Box Breathing",
      type: "breathing",
      scene: { zh: "需要专注、想整理思绪时（可选练习）", tw: "需要專注、想整理思緒時（可選練習）", en: "When you need focus and want to organize your thoughts (optional practice)" },
      purpose: { zh: "用四段等长的节奏练习专注，屏息部分完全可选", tw: "用四段等長的節奏練習專注，屏息部分完全可選", en: "Practice focus with four equal phases; the breath-hold parts are fully optional" },
      steps: {
        zh: ["先做几轮自然呼吸，确认身体舒服", "吸气默数4秒", "可选：轻轻停顿约4秒，不适可直接呼气跳过屏息", "呼气默数4秒", "可选：呼气后停顿约4秒，或直接进入下一轮吸气", "任何时候不舒服，立刻回到自然呼吸"],
        tw: ["先做幾輪自然呼吸，確認身體舒服", "吸氣默數4秒", "可選：輕輕停頓約4秒，不適可直接呼氣跳過屏息", "呼氣默數4秒", "可選：呼氣後停頓約4秒，或直接進入下一輪吸氣", "任何時候不舒服，立刻回到自然呼吸"],
        en: ["Start with a few natural breaths and check that you feel comfortable", "Inhale while counting to 4", "Optional: pause gently for about 4 seconds, or skip the hold and exhale directly", "Exhale while counting to 4", "Optional: pause after exhaling for about 4 seconds, or go straight to the next inhale", "If anything feels uncomfortable, return to natural breathing at once"]
      },
      minutes: 4,
      pattern: { inhale: 4, hold: 4, exhale: 4, holdAfter: 4 },
      caution: { zh: "屏息可选可跳过，不做长屏息，不强迫深吸气；头晕、胸闷、心慌即停。有呼吸或心血管不适者请跳过屏息", tw: "屏息可選可跳過，不做長屏息，不強迫深吸氣；頭暈、胸悶、心慌即停。有呼吸或心血管不適者請跳過屏息", en: "Holds are optional and may be skipped; no long holds, no forced deep breaths. Stop if dizzy, tight-chested, or uneasy. Skip holds if you have breathing or cardiovascular concerns" }
    },
    {
      id: "body-scan",
      zh: "身体扫描",
      tw: "身體掃描",
      en: "Body Scan",
      type: "mindfulness",
      scene: { zh: "说不清哪里累、想重新感知身体时", tw: "說不清哪裡累、想重新感知身體時", en: "When you feel tired but can't pinpoint where, and want to reconnect with your body" },
      purpose: { zh: "逐个部位觉察感觉，不评判、不试图立刻改变", tw: "逐個部位覺察感覺，不評判、不試圖立刻改變", en: "Notice sensations part by part, without judging or trying to fix them at once" },
      steps: {
        zh: ["躺下或坐好，闭眼，做几次自然呼吸", "注意力从脚趾开始，感受温度、压力或麻感", "缓慢向上移动：脚、小腿、大腿、腹部、胸口", "继续到双手、手臂、肩颈、面部与头顶", "某处紧绷时，只留意它，呼吸自然流过", "最后感受全身作为一个整体，慢慢睁眼"],
        tw: ["躺下或坐好，閉眼，做幾次自然呼吸", "注意力從腳趾開始，感受溫度、壓力或麻感", "緩慢向上移動：腳、小腿、大腿、腹部、胸口", "繼續到雙手、手臂、肩頸、面部與頭頂", "某處緊繃時，只留意它，呼吸自然流過", "最後感受全身作為一個整體，慢慢睜眼"],
        en: ["Lie down or sit, close your eyes, and take a few natural breaths", "Begin at the toes, noticing temperature, pressure, or tingling", "Move slowly upward: feet, calves, thighs, belly, chest", "Continue to hands, arms, shoulders, neck, face, and crown", "Where there is tension, simply notice it as breath flows naturally", "Finally sense the whole body at once, then open your eyes slowly"]
      },
      minutes: 10,
      pattern: null,
      caution: { zh: "感到强烈不适或情绪涌起时可睁眼停下，看看周围环境；疼痛明显处不要强行放松", tw: "感到強烈不適或情緒湧起時可睜眼停下，看看周圍環境；疼痛明顯處不要強行放鬆", en: "If strong discomfort or emotions arise, open your eyes, stop, and look around. Do not force painful areas to relax" }
    },
    {
      id: "muscle-relaxation",
      zh: "渐进式肌肉放松",
      tw: "漸進式肌肉放鬆",
      en: "Progressive Muscle Relaxation",
      type: "mindfulness",
      scene: { zh: "肩颈僵硬、全身紧绷时", tw: "肩頸僵硬、全身緊繃時", en: "When your shoulders, neck, or whole body feel tense" },
      purpose: { zh: "先轻微收紧再松开，体会紧与松的差别", tw: "先輕微收緊再鬆開，體會緊與鬆的差別", en: "Gently tense then release, noticing the contrast between tension and ease" },
      steps: {
        zh: ["坐好或躺好，自然呼吸", "双手握拳约5秒，再完全松开，感受松弛", "依次轻收紧小臂、肩膀（耸肩）、面部，再逐一松开", "继续到腹部、大腿、小腿、脚趾，力度以轻微为准", "最后全身静止，留意松开后的感觉"],
        tw: ["坐好或躺好，自然呼吸", "雙手握拳約5秒，再完全鬆開，感受鬆弛", "依次輕收緊小臂、肩膀（聳肩）、面部，再逐一鬆開", "繼續到腹部、大腿、小腿、腳趾，力度以輕微為準", "最後全身靜止，留意鬆開後的感覺"],
        en: ["Sit or lie down and breathe naturally", "Make fists for about 5 seconds, then release fully and feel the ease", "Gently tense forearms, shoulders (shrug), and face in turn, releasing each", "Continue to belly, thighs, calves, and toes, keeping effort light", "Rest still at the end and notice the feeling after release"]
      },
      minutes: 10,
      pattern: null,
      caution: { zh: "力度轻微即可，受伤、疼痛或术后部位跳过；抽筋或疼痛即停", tw: "力度輕微即可，受傷、疼痛或術後部位跳過；抽筋或疼痛即停", en: "Keep effort light. Skip injured, painful, or post-surgery areas. Stop if you cramp or feel pain" }
    },
    {
      id: "five-senses-grounding",
      zh: "五感接地练习",
      tw: "五感接地練習",
      en: "Five Senses Grounding",
      type: "mindfulness",
      scene: { zh: "思绪飘远、感到不真实或慌乱时", tw: "思緒飄遠、感到不真實或慌亂時", en: "When your thoughts drift, or you feel unreal or panicky" },
      purpose: { zh: "借五种感官把注意力带回此时此地", tw: "藉五種感官把注意力帶回此時此地", en: "Use the five senses to bring attention back to here and now" },
      steps: {
        zh: ["说出你看到的5样东西，留意颜色与形状", "留意你触摸到的4样感觉：椅面、衣料、双脚踩地等", "聆听3种声音，远的近的都可以", "分辨2种气味，没有明显气味也可留意空气", "留意1种味道，或舌尖此刻的感觉", "最后做一次自然呼吸，感受自己在当下"],
        tw: ["說出你看到的5樣東西，留意顏色與形狀", "留意你觸摸到的4樣感覺：椅面、衣料、雙腳踩地等", "聆聽3種聲音，遠的近的都可以", "分辨2種氣味，沒有明顯氣味也可留意空氣", "留意1種味道，或舌尖此刻的感覺", "最後做一次自然呼吸，感受自己在當下"],
        en: ["Name 5 things you can see, noticing color and shape", "Notice 4 things you can feel: the chair, clothing, feet on the floor", "Listen for 3 sounds, near or far", "Identify 2 smells, or simply notice the air if none stand out", "Notice 1 taste, or the sensation on your tongue right now", "Finish with a natural breath and sense yourself in the present"]
      },
      minutes: 4,
      pattern: null,
      caution: { zh: "在安全环境中进行；若慌乱持续或加重，请联系信任的人或专业支持", tw: "在安全環境中進行；若慌亂持續或加重，請聯絡信任的人或專業支持", en: "Do this in a safe place. If panic persists or worsens, contact someone you trust or seek professional support" }
    },
    {
      id: "mindful-sitting",
      zh: "正念静坐",
      tw: "正念靜坐",
      en: "Mindful Sitting",
      type: "mindfulness",
      scene: { zh: "想培养专注与觉察的日常练习", tw: "想培養專注與覺察的日常練習", en: "A daily practice for cultivating focus and awareness" },
      purpose: { zh: "安住当下，观察念头来去而不跟随", tw: "安住當下，觀察念頭來去而不跟隨", en: "Rest in the present, watching thoughts come and go without following them" },
      steps: {
        zh: ["选一个安静角落，坐姿稳定舒适", "设定时长，从5分钟开始即可", "注意力放在呼吸或身体触感上", "念头出现时，轻轻标记「在想」，再回到呼吸", "不追求空白或特殊感受，觉察本身就是练习", "铃响后静坐片刻，再慢慢起身"],
        tw: ["選一個安靜角落，坐姿穩定舒適", "設定時長，從5分鐘開始即可", "注意力放在呼吸或身體觸感上", "念頭出現時，輕輕標記「在想」，再回到呼吸", "不追求空白或特殊感受，覺察本身就是練習", "鈴響後靜坐片刻，再慢慢起身"],
        en: ["Choose a quiet corner and sit in a stable, comfortable posture", "Set a duration; starting with 5 minutes is enough", "Rest attention on the breath or body sensations", "When thoughts appear, gently note 'thinking' and return to the breath", "Don't chase blankness or special feelings; awareness itself is the practice", "After the bell, sit a moment longer before getting up slowly"]
      },
      minutes: 8,
      pattern: null,
      caution: { zh: "腿麻腰痛可调整姿势或改坐椅子；情绪强烈时可睁眼、缩短时长或停下", tw: "腿麻腰痛可調整姿勢或改坐椅子；情緒強烈時可睜眼、縮短時長或停下", en: "Adjust posture or use a chair if legs tingle or back aches. If emotions feel intense, open your eyes, shorten, or stop" }
    },
    {
      id: "bedtime-relaxation",
      zh: "睡前放松",
      tw: "睡前放鬆",
      en: "Bedtime Relaxation",
      type: "mindfulness",
      scene: { zh: "睡前思绪停不下来、身体还紧绷时", tw: "睡前思緒停不下來、身體還緊繃時", en: "When your mind won't quiet down before sleep and your body still feels tense" },
      purpose: { zh: "放慢节奏，让身心从白天模式过渡到休息", tw: "放慢節奏，讓身心從白天模式過渡到休息", en: "Slow down and ease body and mind from daytime mode into rest" },
      steps: {
        zh: ["调暗灯光，放下手机，躺到床上", "做几轮温和的延长呼气，不强迫深吸气", "从头到脚逐个部位在心里说「松开」", "念头浮现时，想象把它放在明天的清单上", "注意力回到被褥的重量与呼吸的起伏", "不追求立刻睡着，休息本身也很好"],
        tw: ["調暗燈光，放下手機，躺到床上", "做幾輪溫和的延長呼氣，不強迫深吸氣", "從頭到腳逐個部位在心裡說「鬆開」", "念頭浮現時，想像把它放在明天的清單上", "注意力回到被褥的重量與呼吸的起伏", "不追求立刻睡著，休息本身也很好"],
        en: ["Dim the lights, put your phone down, and lie in bed", "Take a few gentle longer exhales without forcing deep inhales", "Move from head to toe, silently saying 'soften' to each part", "When thoughts arise, imagine placing them on tomorrow's list", "Return attention to the weight of the blanket and the rise and fall of breath", "Don't chase instant sleep; resting itself is worthwhile"]
      },
      minutes: 10,
      pattern: null,
      caution: { zh: "不强迫深吸气或屏息，头晕胸闷即停并恢复自然呼吸；长期失眠请寻求专业帮助", tw: "不強迫深吸氣或屏息，頭暈胸悶即停並恢復自然呼吸；長期失眠請尋求專業幫助", en: "Do not force deep breaths or holds; stop if dizzy or tight-chested and breathe naturally. Seek professional help for persistent insomnia" }
    },
    {
      id: "emotional-release-writing",
      zh: "情绪释放书写",
      tw: "情緒釋放書寫",
      en: "Emotional Release Writing",
      type: "writing",
      scene: { zh: "情绪堵在心里、说不出口时", tw: "情緒堵在心裡、說不出口時", en: "When emotions feel stuck inside and hard to say out loud" },
      purpose: { zh: "把感受写下来，看清它，也给它一个出口", tw: "把感受寫下來，看清它，也給它一個出口", en: "Write feelings down to see them clearly and give them an outlet" },
      steps: {
        zh: ["设定10分钟，准备纸笔或打开日记", "写下此刻最强烈的情绪，给它一个名字", "不停笔地写：发生了什么、我想到什么、身体有什么感觉", "写下这份情绪背后的需要：我真正想要的是什么", "最后写一句对自己温和的话，合上本子，深呼吸一次"],
        tw: ["設定10分鐘，準備紙筆或打開日記", "寫下此刻最強烈的情緒，給它一個名字", "不停筆地寫：發生了什麼、我想到什麼、身體有什麼感覺", "寫下這份情緒背後的需要：我真正想要的是什麼", "最後寫一句對自己溫和的話，合上本子，深呼吸一次"],
        en: ["Set 10 minutes and prepare paper or open your journal", "Write down the strongest emotion right now and give it a name", "Keep writing without stopping: what happened, what you thought, what your body feels", "Write the need behind the emotion: what do you truly want", "End with one kind sentence to yourself, close the notebook, and take a breath"]
      },
      minutes: 10,
      pattern: null,
      caution: { zh: "书写内容只属于你，可妥善保存或销毁；若情绪过强难以平复，请停下并联系信任的人或专业支持", tw: "書寫內容只屬於你，可妥善保存或銷毀；若情緒過強難以平復，請停下並聯絡信任的人或專業支持", en: "Your writing belongs only to you; store or destroy it as you wish. If emotions feel overwhelming, stop and contact someone you trust or seek professional support" }
    },
    {
      id: "gratitude-awareness",
      zh: "感恩觉察",
      tw: "感恩覺察",
      en: "Gratitude Awareness",
      type: "writing",
      scene: { zh: "日子平淡或低落、想重新看见已有之物时", tw: "日子平淡或低落、想重新看見已有之物時", en: "When days feel flat or low and you want to notice what is already here" },
      purpose: { zh: "具体地留意生活中的善意与支持，而非强迫乐观", tw: "具體地留意生活中的善意與支持，而非強迫樂觀", en: "Notice kindness and support in concrete detail, without forcing optimism" },
      steps: {
        zh: ["回想今天或最近一周的三件小事", "逐件写下：发生了什么、谁参与其中", "写下它为什么对你重要，身体有什么感觉", "可以是一杯热水、一次让座、一句问候", "最后默念一句感谢，或把感谢传达给对方"],
        tw: ["回想今天或最近一週的三件小事", "逐件寫下：發生了什麼、誰參與其中", "寫下它為什麼對你重要，身體有什麼感覺", "可以是一杯熱水、一次讓座、一句問候", "最後默念一句感謝，或把感謝傳達給對方"],
        en: ["Recall three small things from today or the past week", "Write each one: what happened and who was part of it", "Note why it matters to you and how your body feels remembering it", "It can be a cup of warm water, someone giving up a seat, a kind greeting", "End by silently giving thanks, or pass your thanks to that person"]
      },
      minutes: 6,
      pattern: null,
      caution: { zh: "低落时写不出也不必勉强，感恩不是掩盖痛苦；允许难过与感恩同时存在", tw: "低落時寫不出也不必勉強，感恩不是掩蓋痛苦；允許難過與感恩同時存在", en: "If nothing comes when you feel low, don't force it. Gratitude is not hiding pain; sadness and gratitude can coexist" }
    }
  ]
};
if (typeof module !== "undefined" && module.exports) { module.exports = window.EXERCISE_DB; }
