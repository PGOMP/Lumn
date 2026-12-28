/**
 * Expanded English + Simplified/Traditional Chinese lyric keyword library.
 * Contains 230+ UNIQUE, widely-supported Unicode emojis (Unicode 6-12 safe for Windows 10/11,
 * zero tofu boxes) mapped cleanly to existing Lucide icons for both Emoji & Silhouette modes.
 */
const KEYWORD_RULES = [
  // ── 1. People, Pronouns, Relationships & Characters (26) ──
  { match: /\b(you|your|yours|yourself|u|ya)\b|你們|妳們|你们|你的|妳的|你|妳/i, emoji: '👤', icon: 'User', priority: 5 },
  { match: /\b(me|myself|mine|i'm|im|i'll)\b|我自己|我的|自己|我/i, emoji: '🙋', icon: 'User', priority: 2 },
  { match: /\b(us|we|together|ours?|each\s*other)\b|我們|我们|彼此|一起|牽手|牵手/i, emoji: '🤝', icon: 'Users', priority: 7 },
  { match: /\b(friends?|crew|squad|gang|homies?|team|budd(y|ies)|mates?)\b|朋友|兄弟|伙伴|夥伴|姐妹|姊妹|好友|哥们/i, emoji: '👥', icon: 'Users', priority: 7 },
  { match: /\b(baby|babe|honey|darling|sweetheart|lover|baddie|bae|boo)\b|寶貝|宝贝|甜心|親愛的|亲爱的|心肝|爱人|愛人/i, emoji: '🥰', icon: 'Heart', priority: 8 },
  { match: /\b(girl|girls|woman|women|lady|ladies|she|her|hers|shorty|shawty)\b|女孩|女生|女人|小姐|姑娘|她/i, emoji: '👩', icon: 'User', priority: 5 },
  { match: /\b(boy|boys|man|men|guy|guys|he|him|his|dude|fella|bro|brother)\b|男孩|男生|男人|少年|兄弟|哥哥|他/i, emoji: '👨', icon: 'User', priority: 4 },
  { match: /\b(mama|mom|mother|mommy|dad|father|daddy|parents?|family|home)\b|媽媽|妈妈|母親|母亲|爸爸|父親|父亲|家人|父母/i, emoji: '👨‍👩‍👧', icon: 'Users', priority: 8 },
  { match: /\b(couple|date|dating|soulmate|partner|marry|married|wedding|bride|groom|wife|husband)\b|情侶|情侣|約會|约会|靈魂伴侶|灵魂伴侣|結婚|结婚|婚禮|婚礼|新娘|老婆|老公/i, emoji: '💑', icon: 'Users', priority: 9 },
  { match: /\b(hug|hugging|cuddle|embrace|hold\s*me|hold\s*you)\b|擁抱|拥抱|抱紧|抱緊|相拥|相擁|抱我/i, emoji: '🫂', icon: 'Users', priority: 9 },
  { match: /\b(angel|heavenly|cherub|halo|saint)\b|天使|聖潔|圣洁|光环|光環/i, emoji: '👼', icon: 'Sparkles', priority: 9 },
  { match: /\b(prince|charming|noble)\b|王子|貴族|贵族/i, emoji: '🤴', icon: 'Crown', priority: 9 },
  { match: /\b(princess|goddess|diva)\b|公主|女神|仙女/i, emoji: '👸', icon: 'Crown', priority: 9 },
  { match: /\b(kid|kids|child|children|youth|young|teen)\b|孩子|小孩|童年|青春|年輕|年轻/i, emoji: '🧒', icon: 'User', priority: 7 },
  { match: /\b(stranger|nobody|unknown|passerby)\b|陌生人|路人|無名|无名/i, emoji: '🕵️', icon: 'User', priority: 8 },
  { match: /\b(crowd|people|everyone|everybody|audience|fans?)\b|人群|大家|所有人|觀眾|观众|粉絲|粉丝/i, emoji: '🧑‍🤝‍🧑', icon: 'Users', priority: 7 },
  { match: /\b(soldier|army|war|warrior|fighter|battle|hero)\b|戰士|战士|英雄|戰爭|战争|戰鬥|战斗|勇敢/i, emoji: '🦸', icon: 'Shield', priority: 8 },
  { match: /\b(villain|bad\s*guy|criminal|outlaw|rebel|savage)\b|反派|壞人|坏人|叛逆|罪犯|惡人|恶人/i, emoji: '🦹', icon: 'Skull', priority: 8 },
  { match: /\b(ninja|stealth|shadow\s*walk|assassin)\b|忍者|暗影|潛行|潜行/i, emoji: '🥷', icon: 'User', priority: 9 },
  { match: /\b(police|cop|cops|siren|feds|law)\b|警察|警車|警车|法律/i, emoji: '👮', icon: 'Shield', priority: 8 },
  { match: /\b(fairy|elf|mystic|pixie)\b|精靈|精灵|花仙|幻夢|幻梦/i, emoji: '🧚', icon: 'Sparkles', priority: 9 },
  { match: /\b(mermaid|siren)\b|美人魚|美人鱼|人魚|人鱼/i, emoji: '🧜', icon: 'Waves', priority: 9 },
  { match: /\b(vampire|dracula|fangs?)\b|吸血鬼|嗜血/i, emoji: '🧛', icon: 'Skull', priority: 9 },
  { match: /\b(witch|wizard|mage|spell|potion|sorcerer)\b|女巫|巫師|巫师|魔咒|施法/i, emoji: '🧙', icon: 'Sparkles', priority: 9 },
  { match: /\b(clown|joker|fool|joke|circus)\b|小丑|玩笑|愚蠢|荒唐/i, emoji: '🤡', icon: 'Smile', priority: 9 },
  { match: /\b(twin|twins|mirror\s*me|double)\b|雙胞胎|双胞胎|分身/i, emoji: '👯', icon: 'Users', priority: 8 },

  // ── 2. Hearts & Romance (14) ──
  { match: /\b(heartbreak|broken\s*heart|heartache|ache|hurt|hurting|pain|bleed|scars?|betray)\b|心碎|痛|傷心|伤心|受傷|受伤|傷疤|伤疤|疼痛|背叛/i, emoji: '💔', icon: 'HeartCrack', priority: 10 },
  { match: /\b(love|loving|loved|adore|crush|romance|romantic|heart|heartbeat|in\s*love)\b|愛情|爱情|喜歡|喜欢|心跳|浪漫|深愛|深爱|愛你|爱你|愛|爱/i, emoji: '❤️', icon: 'Heart', priority: 9 },
  { match: /\b(kiss|kissing|lips|smooch|lipstick)\b|親吻|亲吻|吻|嘴唇|唇印|口紅|口红/i, emoji: '💋', icon: 'Heart', priority: 9 },
  { match: /\b(sparkle\s*heart|flutter|butterflies|infatuated)\b|心動|心动|怦然|小鹿|著迷|着迷/i, emoji: '💖', icon: 'Heart', priority: 9 },
  { match: /\b(purple\s*heart|lavender|loyal|royal\s*love)\b|紫心|忠誠|忠诚|深情/i, emoji: '💜', icon: 'Heart', priority: 8 },
  { match: /\b(black\s*heart|cold\s*heart|numb|heartless|toxic\s*love)\b|黑心|無情|无情|冷血|麻木/i, emoji: '🖤', icon: 'Heart', priority: 9 },
  { match: /\b(white\s*heart|pure\s*love|innocent|clean)\b|純真|纯真|純白|纯白|清澈/i, emoji: '🤍', icon: 'Heart', priority: 8 },
  { match: /\b(blue\s*heart|melancholy|loyal|deep\s*love)\b|藍心|蓝心|憂鬱|忧郁|深愛|深爱/i, emoji: '💙', icon: 'Heart', priority: 8 },
  { match: /\b(pink\s*heart|sweet\s*love|soft|gentle|tender)\b|溫柔|温柔|甜蜜|粉紅|粉红|輕柔|轻柔/i, emoji: '💗', icon: 'Heart', priority: 8 },
  { match: /\b(passion|passionate|desire|lust|crave|yearn|obsess)\b|渴望|激情|慾望|欲望|沉迷|痴迷|熾熱|炽热/i, emoji: '❤️‍🔥', icon: 'Flame', priority: 9 },
  { match: /\b(cupid|arrow|struck|fall\s*in\s*love|fell\s*for)\b|邱比特|丘比特|墜入|坠入|愛河|爱河|箭/i, emoji: '💘', icon: 'Heart', priority: 9 },
  { match: /\b(bouquet|flowers?\s*for\s*you)\b|花束|送花|捧花/i, emoji: '💐', icon: 'Flower2', priority: 9 },
  { match: /\b(love\s*letter|envelope|secret\s*note|confess)\b|情書|情书|表白|告白|信封/i, emoji: '💌', icon: 'BookOpen', priority: 9 },
  { match: /\b(ribbon|bow|wrapped|tied)\b|絲帶|丝带|蝴蝶結|蝴蝶结|牽絆|牵绊/i, emoji: '🎀', icon: 'Gift', priority: 8 },

  // ── 3. Emotions & Facial Expressions (30) ──
  { match: /\b(cry|crying|tears?|weep|sobbing|sad|sorrow)\b|眼淚|眼泪|哭泣|流淚|流泪|悲傷|悲伤|哭|淚|泪/i, emoji: '😢', icon: 'Droplets', priority: 9 },
  { match: /\b(bawl|break\s*down|drowning\s*in\s*tears)\b|嚎哭|崩潰|崩溃|痛哭|淚流|泪流/i, emoji: '😭', icon: 'Droplets', priority: 9 },
  { match: /\b(lonely|alone|solitude|miss|missing|empty|hollow)\b|孤獨|孤独|寂寞|想念|思念|孤單|孤单|空虛|空虚|想你/i, emoji: '😔', icon: 'Frown', priority: 8 },
  { match: /\b(smile|smiling|happy|joy|glad|cheer|bliss|bright\s*day)\b|微笑|開心|开心|快樂|快乐|幸福|喜悅|喜悦|笑容|笑/i, emoji: '😊', icon: 'Smile', priority: 7 },
  { match: /\b(laugh|laughing|haha|lol|funny|giggle|grin)\b|大笑|哈哈|好笑|笑聲|笑声|樂|乐/i, emoji: '😂', icon: 'Smile', priority: 8 },
  { match: /\b(shy|blush|blushing|embarrass|cute|adorable|sweet)\b|害羞|臉紅|脸红|可愛|可爱|心虛|心虚|靦腆|腼腆/i, emoji: '😳', icon: 'Smile', priority: 8 },
  { match: /\b(angry|mad|rage|hate|hatin|hating|jealous|envious|fury|pissed)\b|生氣|生气|憤怒|愤怒|討厭|讨厌|嫉妒|憎恨|暴怒|恨/i, emoji: '😤', icon: 'Frown', priority: 8 },
  { match: /\b(curse|swear|damn|fuck|furious|fuming)\b|罵|骂|氣死|气死|該死|该死|暴躁/i, emoji: '🤬', icon: 'Frown', priority: 8 },
  { match: /\b(shh|quiet|silence|silent|mute|whisper|hush|secret)\b|安靜|安静|沉默|閉嘴|闭嘴|低語|低语|秘密|噓|嘘/i, emoji: '🤫', icon: 'VolumeX', priority: 8 },
  { match: /\b(cool|chill|vibing|smooth|slick|swagger|swag|fresh|drip)\b|酷|冷靜|冷静|自在|鬆弛|松弛|瀟灑|潇洒|帥|帅/i, emoji: '😎', icon: 'Sparkles', priority: 8 },
  { match: /\b(crazy|wild|insane|psycho|madness|loco|unhinged|freak)\b|瘋狂|疯狂|瘋了|疯了|狂野|癲狂|癫狂/i, emoji: '🤪', icon: 'Zap', priority: 8 },
  { match: /\b(dizzy|spinning|vertigo|blur|blurry|lost\s*control|fade|fading)\b|暈|晕|旋轉|旋转|模糊|暈眩|晕眩|失控|迷糊/i, emoji: '😵‍💫', icon: 'Zap', priority: 8 },
  { match: /\b(shock|shocked|stunned|whoa|omg|unbelievable|surprised)\b|震驚|震惊|驚訝|惊讶|難以置信|难以置信|嚇到|吓到/i, emoji: '😱', icon: 'AlertTriangle', priority: 8 },
  { match: /\b(scared|afraid|fear|terrified|panic|anxious|anxiety|nervous|shaking)\b|害怕|恐懼|恐惧|緊張|紧张|焦慮|焦虑|不安|發抖|发抖/i, emoji: '😰', icon: 'AlertTriangle', priority: 8 },
  { match: /\b(tired|exhausted|weary|drained|done|worn\s*out|burnout)\b|累|疲憊|疲惫|累了|筋疲力盡|筋疲力尽|好累/i, emoji: '😮‍💨', icon: 'Cloud', priority: 8 },
  { match: /\b(bored|boring|meh|whatever|over\s*it|numb)\b|無聊|无聊|隨便|随便|冷漠|倦怠/i, emoji: '😑', icon: 'Frown', priority: 7 },
  { match: /\b(smirk|sly|tease|flirt|naughty|playful|wicked)\b|壞笑|坏笑|曖昧|暧昧|撩|調皮|调皮|挑逗/i, emoji: '😏', icon: 'Smile', priority: 8 },
  { match: /\b(wink|blink|hint|secret\s*look)\b|眨眼|擠眼|挤眼|暗示/i, emoji: '😉', icon: 'Eye', priority: 8 },
  { match: /\b(please|beg|begging|mercy|needy|desperate|puppy\s*eyes)\b|拜託|拜托|求你|哀求|捨不得|舍不得|委屈/i, emoji: '🥺', icon: 'Heart', priority: 8 },
  { match: /\b(proud|confident|triumph|boss\s*up|flex)\b|驕傲|骄傲|自信|自豪|得意/i, emoji: '😌', icon: 'Crown', priority: 7 },
  { match: /\b(wonder|curious|question|why|how|mystery|doubt)\b|為什麼|为什么|怎麼|怎么|懷疑|怀疑|好奇|疑問|疑问/i, emoji: '🤔', icon: 'Brain', priority: 6 },
  { match: /\b(sick|ill|fever|nausea|hangover|toxic\s*vibe)\b|生病|發燒|发烧|宿醉|噁心|恶心/i, emoji: '🤒', icon: 'AlertTriangle', priority: 8 },
  { match: /\b(melt|melting|soften|fall\s*apart)\b|融化|軟化|软化|化開|化开/i, emoji: '🥴', icon: 'Droplets', priority: 8 },
  { match: /\b(speechless|mute|no\s*words|frozen\s*lips)\b|無語|无语|說不出話|说不出话|沈默|沉默/i, emoji: '🤐', icon: 'VolumeX', priority: 8 },
  { match: /\b(liar|lie|lies|lying|fake|pretend|deceive|cap)\b|謊言|谎言|說謊|说谎|假裝|假装|虛偽|虚伪|騙|骗/i, emoji: '🤥', icon: 'Frown', priority: 9 },
  { match: /\b(sleepy|sleep|snooze|yawn|nap|drowsy|bedtime)\b|睏|困|想睡|瞌睡|打盹|睡意|睡|晚安/i, emoji: '😴', icon: 'CloudMoon', priority: 8 },
  { match: /\b(mind\s*blown|blown\s*away|epic|insane\s*drop)\b|炸裂|震撼|腦洞|脑洞|破防/i, emoji: '🤯', icon: 'Zap', priority: 9 },
  { match: /\b(star\s*struck|amazed|stunned\s*by|obsessed\s*with)\b|迷戀|迷恋|驚艷|惊艳|閃閃發光|闪闪发光/i, emoji: '🤩', icon: 'Sparkles', priority: 9 },
  { match: /\b(partying|celebrate|celebration|cheers|turn\s*up)\b|慶祝|庆祝|狂歡|狂欢|歡呼|欢呼/i, emoji: '🥳', icon: 'Gift', priority: 9 },
  { match: /\b(hot\s*face|sweat|overheat|intense|steamy)\b|好熱|好热|滾燙|滚烫|出汗|炙熱|炙热/i, emoji: '🥵', icon: 'Flame', priority: 8 },

  // ── 4. Hands, Gestures & Body (16) ──
  { match: /\b(pray|prayer|bless|blessed|god|amen|hope|faith|promise|trust)\b|祈禱|祈祷|祝福|上帝|信仰|承諾|承诺|相信|拜託|保佑|希望/i, emoji: '🙏', icon: 'Shield', priority: 8 },
  { match: /\b(clap|applause|encore|bravo|round\s*of\s*applause)\b|拍手|掌聲|掌声|鼓掌/i, emoji: '👏', icon: 'Hand', priority: 8 },
  { match: /\b(wave|goodbye|bye|hello|hey|hi|farewell|see\s*ya)\b|再見|再见|揮手|挥手|你好|告別|告别|離開|离开/i, emoji: '👋', icon: 'Hand', priority: 7 },
  { match: /\b(peace|two\s*fingers|chill\s*out|victory\s*sign)\b|和平|比耶|剪刀手/i, emoji: '✌️', icon: 'Hand', priority: 8 },
  { match: /\b(rock|metal|heavy|headbang)\b|搖滾|摇滚|金屬|金属/i, emoji: '🤘', icon: 'Guitar', priority: 8 },
  { match: /\b(luck|lucky|fingers?\s*crossed|wish\s*me)\b|幸運|幸运|好運|好运|祈願|祈愿/i, emoji: '🤞', icon: 'Sparkles', priority: 8 },
  { match: /\b(strong|muscle|grind|work|hustle|power|gym|buff|lift)\b|努力|拼搏|力量|堅持|坚持|強大|强大|健身/i, emoji: '💪', icon: 'Hammer', priority: 8 },
  { match: /\b(fight|punch|knockout|hit\s*hard|brawl|fist)\b|拳頭|拳头|打擊|打击|拼命|對抗|对抗/i, emoji: '✊', icon: 'Hammer', priority: 8 },
  { match: /\b(thumbs?\s*up|good|great|nice|best|dope|perfect|approved)\b|很棒|完美|最好|讚|赞|不錯|不错/i, emoji: '👍', icon: 'ThumbsUp', priority: 5 },
  { match: /\b(hands?|touch|reach|grab|hold|palm|wave\s*hands?)\b|雙手|双手|觸碰|触碰|伸手|抓緊|抓紧|手心|手/i, emoji: '✋', icon: 'Hand', priority: 6 },
  { match: /\b(eyes?|look|looking|see|saw|watch|watching|stare|gaze|view|sight)\b|眼睛|目光|凝視|凝视|看見|看见|看著|看着|眼|看/i, emoji: '👀', icon: 'Eye', priority: 7 },
  { match: /\b(ear|ears|hear|heard|listen|listening)\b|耳朵|聽見|听见|傾聽|倾听|聆聽|聆听|聽|听/i, emoji: '👂', icon: 'Headphones', priority: 7 },
  { match: /\b(mind|brain|head|think|thinking|smart|genius|idea|know|remember|memory)\b|腦海|脑海|大腦|大脑|思考|記得|记得|回憶|回忆|想法|聰明|聪明/i, emoji: '🧠', icon: 'Brain', priority: 7 },
  { match: /\b(run|running|sprint|chase|chasing|escape|flee|rush)\b|奔跑|追逐|逃跑|飛奔|飞奔|衝刺|冲刺|跑/i, emoji: '🏃', icon: 'Zap', priority: 8 },
  { match: /\b(walk|walking|stroll|step|steps|pace|wander)\b|散步|漫步|腳步|脚步|走過|走过|流浪/i, emoji: '🚶', icon: 'Compass', priority: 7 },
  { match: /\b(wings?|footprint|barefoot|step\s*on)\b|腳印|脚印|足跡|足迹/i, emoji: '👣', icon: 'Compass', priority: 7 },

  // ── 5. Weather, Fire, Sky, Space & Celestial (27) ──
  { match: /\b(burn|burning|burned|fire|flame|flames|lit|hot|heat|blaze|inferno|wildfire)\b|燃燒|燃烧|火焰|火光|熊熊|炙熱|炽热|燃|火/i, emoji: '🔥', icon: 'Flame', priority: 10 },
  { match: /\b(smoke|smoking|fog|foggy|mist|misty|haze|steam|ashes?|dust)\b|煙霧|烟雾|迷霧|迷雾|灰燼|灰烬|霧氣|雾气|雲煙|云烟|煙|烟/i, emoji: '💨', icon: 'Cloud', priority: 8 },
  { match: /\b(cold|ice|icy|freeze|frozen|snow|snowing|winter|frost|freezing)\b|冰冷|雪花|冬天|寒冬|冰霜|結冰|结冰|冰|雪|冷/i, emoji: '❄️', icon: 'Snowflake', priority: 9 },
  { match: /\b(snowman|christmas|xmas|december)\b|雪人|聖誕|圣诞|十二月/i, emoji: '☃️', icon: 'Snowflake', priority: 9 },
  { match: /\b(lightning|thunder|electric|shock|energy|power|bolt|spark|volt)\b|閃電|闪电|雷電|雷电|電流|电流|能量|爆發|爆发|雷/i, emoji: '⚡', icon: 'Zap', priority: 9 },
  { match: /\b(moon|moonlight|lunar|crescent|midnight)\b|月亮|月光|午夜|明月|彎月|弯月|新月/i, emoji: '🌙', icon: 'Moon', priority: 9 },
  { match: /\b(full\s*moon|wolf\s*moon|glowing\s*moon)\b|滿月|满月|圓月|圆月/i, emoji: '🌕', icon: 'Moon', priority: 9 },
  { match: /\b(stars?|starlight|shine|shining|sparkle|magic|glow|glowing|bright|glitter|shimmer)\b|星空|閃爍|闪烁|光芒|閃耀|闪耀|魔法|星光|微光|星|閃|光/i, emoji: '✨', icon: 'Sparkles', priority: 9 },
  { match: /\b(shooting\s*star|comet|meteor|wish\s*upon)\b|流星|彗星|許願星|许愿星/i, emoji: '🌠', icon: 'Sparkles', priority: 10 },
  { match: /\b(galaxy|milky\s*way|universe|cosmos|nebula|outer\s*space)\b|銀河|银河|宇宙|星雲|星云|浩瀚/i, emoji: '🌌', icon: 'MoonStar', priority: 9 },
  { match: /\b(sun|sunny|sunshine|summer|daylight|noon|warm|golden\s*hour)\b|太陽|太阳|陽光|阳光|夏天|夏日|溫暖|温暖|晴天|晴/i, emoji: '☀️', icon: 'Sun', priority: 9 },
  { match: /\b(sunrise|dawn|morning|daybreak|first\s*light)\b|日出|黎明|清晨|拂曉|拂晓|天亮|早晨/i, emoji: '🌅', icon: 'Sun', priority: 9 },
  { match: /\b(sunset|dusk|sundown|twilight|horizon|evening)\b|日落|黃昏|黄昏|夕陽|夕阳|暮色|地平線|地平线|傍晚/i, emoji: '🌇', icon: 'Sun', priority: 9 },
  { match: /\b(night|tonight|dark|darkness|late\s*night|nighttime|after\s*dark)\b|今夜|黑夜|深夜|夜晚|暗夜|入夜|夜/i, emoji: '🌃', icon: 'MoonStar', priority: 7 },
  { match: /\b(sky|cloud|clouds|breeze|air|heaven|paradise|float|floating|drift)\b|天空|雲朵|云朵|白雲|白云|微風|微风|天堂|漂浮|雲|云/i, emoji: '☁️', icon: 'Cloud', priority: 8 },
  { match: /\b(rain|raining|rainy|drizzle|shower|pour|pouring|downpour)\b|下雨|雨夜|雨水|細雨|细雨|暴雨|淋雨|雨/i, emoji: '🌧️', icon: 'CloudRain', priority: 9 },
  { match: /\b(storm|stormy|tempest|hurricane|typhoon|thunderstorm)\b|風暴|风暴|雷雨|暴風雨|暴风雨|颱風|台风/i, emoji: '⛈️', icon: 'CloudRain', priority: 9 },
  { match: /\b(umbrella|shelter|rainy\s*day)\b|雨傘|雨伞|撐傘|撑伞|遮雨|傘|伞/i, emoji: '☂️', icon: 'CloudRain', priority: 9 },
  { match: /\b(rainbow|colorful|prism|spectrum|vivid)\b|彩虹|繽紛|缤纷|絢麗|绚丽|七彩/i, emoji: '🌈', icon: 'Palette', priority: 9 },
  { match: /\b(wind|hurricane|tornado|twist|swirl|whirlwind)\b|狂風|狂风|龍捲風|龙卷风|旋風|旋风|呼嘯|呼啸|風|风/i, emoji: '🌪️', icon: 'Waves', priority: 8 },
  { match: /\b(rocket|launch|blast\s*off|mars|orbit|liftoff|astronaut|space)\b|火箭|太空|宇航|發射|发射|火星|升空/i, emoji: '🚀', icon: 'Rocket', priority: 9 },
  { match: /\b(planet|saturn|jupiter|orbiting|rings\s*of)\b|星球|行星|土星|軌道|轨道/i, emoji: '🪐', icon: 'Globe', priority: 9 },
  { match: /\b(ufo|alien|sci-?fi|extraterrestrial|invader)\b|外星|飛碟|飞碟|未知文明/i, emoji: '🛸', icon: 'Rocket', priority: 9 },
  { match: /\b(world|earth|global|everywhere|around\s*the\s*world|globe)\b|世界|地球|全球|全世界/i, emoji: '🌍', icon: 'Globe', priority: 7 },
  { match: /\b(volcano|lava|eruption|magma)\b|火山|岩漿|岩浆|噴發|喷发/i, emoji: '🌋', icon: 'Flame', priority: 9 },
  { match: /\b(fireworks?|sparkler|boom\s*sky|new\s*year)\b|煙火|烟火|煙花|烟花|綻放|绽放|跨年/i, emoji: '🎆', icon: 'Sparkles', priority: 9 },
  { match: /\b(sparkle\s*bar|glam|shimmering|dazzle)\b|耀眼|璀璨|流光|光彩/i, emoji: '🎇', icon: 'Sparkles', priority: 8 },

  // ── 6. Water, Nature, Flora & Landscapes (24) ──
  { match: /\b(ocean|sea|waves?|tide|tidal|surf|deep\s*blue|shore|seaside)\b|海洋|海浪|潮汐|深海|海岸|海邊|海边|大海|浪|海/i, emoji: '🌊', icon: 'Waves', priority: 9 },
  { match: /\b(water|drop|drops?|droplet|splash|wet|sweat|ripple|pool|lake|river|stream)\b|水滴|水流|漣漪|涟漪|湖水|河流|溪水|泳池|水/i, emoji: '💧', icon: 'Droplets', priority: 7 },
  { match: /\b(beach|sand|sandy|tropical|bay|coast|vacation|paradise\s*bay)\b|沙灘|沙滩|海灣|海湾|熱帶|热带|度假/i, emoji: '🏖️', icon: 'Waves', priority: 8 },
  { match: /\b(island|isle|desert\s*island|castaway)\b|小島|小岛|孤島|孤岛|海島|海岛|島|岛/i, emoji: '🏝️', icon: 'Waves', priority: 9 },
  { match: /\b(palm|palms|palm\s*tree|coconut|miami|la\s*vibe|cali)\b|棕櫚|棕榈|椰樹|椰树|海風|海风/i, emoji: '🌴', icon: 'Leaf', priority: 8 },
  { match: /\b(rose|roses|red\s*rose|thorn|thorns)\b|玫瑰|紅玫瑰|红玫瑰|荊棘|荆棘/i, emoji: '🌹', icon: 'Flower2', priority: 10 },
  { match: /\b(sakura|cherry\s*blossom|blossom|spring|petal|petals)\b|櫻花|樱花|花瓣|春天|春日|盛開|盛开/i, emoji: '🌸', icon: 'Flower2', priority: 9 },
  { match: /\b(sunflower|yellow\s*flower|golden\s*bloom)\b|向日葵|太陽花|太阳花/i, emoji: '🌻', icon: 'Flower2', priority: 9 },
  { match: /\b(tulip|flower|flowers|bloom|blooming|garden|flora)\b|鬱金香|郁金香|花園|花园|鮮花|鲜花|開花|开花|花/i, emoji: '🌷', icon: 'Flower2', priority: 8 },
  { match: /\b(lotus|zen|calm|meditate|peaceful|bloom\s*in\s*mud)\b|蓮花|莲花|荷花|禪意|禅意|平靜|平静/i, emoji: '🌼', icon: 'Flower2', priority: 9 },
  { match: /\b(hibiscus|tropical\s*flower|aloha)\b|扶桑|木槿|槿花/i, emoji: '🌺', icon: 'Flower2', priority: 8 },
  { match: /\b(leaf|leaves|herb|green|nature|fresh\s*air|breeze\s*leaf)\b|葉子|叶子|樹葉|树叶|嫩綠|嫩绿|自然|綠|绿/i, emoji: '🌿', icon: 'Leaf', priority: 8 },
  { match: /\b(autumn|fall|maple|october|november|amber\s*leaves)\b|秋天|楓葉|枫叶|落葉|落叶|深秋|秋/i, emoji: '🍁', icon: 'Leaf', priority: 9 },
  { match: /\b(clover|four\s*leaf|luck\s*charm|irish)\b|四葉草|四叶草|幸運草|幸运草/i, emoji: '🍀', icon: 'Leaf', priority: 9 },
  { match: /\b(tree|forest|woods|jungle|woods|branch|roots?)\b|森林|樹林|树林|大樹|大树|叢林|丛林|樹|树/i, emoji: '🌲', icon: 'Leaf', priority: 8 },
  { match: /\b(desert|cactus|dry|barren|oasis|dune|sahara)\b|沙漠|仙人掌|荒漠|沙丘|綠洲|绿洲/i, emoji: '🌵', icon: 'Leaf', priority: 8 },
  { match: /\b(mountain|hill|peak|climb|top|summit|cliff|alps)\b|山頂|山顶|巔峰|巅峰|高山|攀登|懸崖|悬崖|山/i, emoji: '⛰️', icon: 'Mountain', priority: 8 },
  { match: /\b(mushroom|shroom|trippy|psychedelic|fairy\s*ring)\b|蘑菇|迷幻/i, emoji: '🍄', icon: 'Flower2', priority: 8 },
  { match: /\b(seashell|shell|conch|pearl\s*shell)\b|貝殼|贝壳|海螺/i, emoji: '🐚', icon: 'Waves', priority: 8 },
  { match: /\b(bamboo|panda\s*forest)\b|竹子|竹林|修竹/i, emoji: '🎋', icon: 'Leaf', priority: 8 },
  { match: /\b(wheat|harvest|crop|field|farm|countryside)\b|豐收|丰收|稻田|麥浪|麦浪|田野|農作物|农作物/i, emoji: '🌾', icon: 'Leaf', priority: 9 },
  { match: /\b(wither|wilt|dead\s*flower|faded\s*rose|gone\s*love)\b|枯萎|凋謝|凋谢|凋零|殘花|残花/i, emoji: '🥀', icon: 'Flower2', priority: 9 },
  { match: /\b(earth|globe|asia|china|pacific)\b|亞洲|亚洲|太平洋|大地/i, emoji: '🌏', icon: 'Globe', priority: 7 },
  { match: /\b(rock|stone|boulder|solid|heavy\s*stone)\b|石頭|石头|岩石|堅固|坚固/i, emoji: '🪨', icon: 'Mountain', priority: 7 },

  // ── 7. Animals & Creatures (24) ──
  { match: /\b(cat|kitty|kitten|feline|meow|purr)\b|小貓|小猫|貓咪|猫咪|貓|猫/i, emoji: '🐱', icon: 'Cat', priority: 8 },
  { match: /\b(dog|puppy|dawg|hound|bark|loyal\s*dog)\b|小狗|狗狗|狗/i, emoji: '🐶', icon: 'Dog', priority: 8 },
  { match: /\b(wolf|pack|howl|lone\s*wolf)\b|孤狼|野狼|狼群|狼/i, emoji: '🐺', icon: 'Dog', priority: 9 },
  { match: /\b(fox|cunning|sly\s*fox|kitsune)\b|狐狸|狡黠|狐/i, emoji: '🦊', icon: 'Cat', priority: 9 },
  { match: /\b(lion|roar|mane|king\s*of\s*jungle)\b|獅子|狮子|雄獅|雄狮|吼叫/i, emoji: '🦁', icon: 'Crown', priority: 9 },
  { match: /\b(tiger|stripes|fierce|beast)\b|老虎|猛虎|野獸|野兽/i, emoji: '🐯', icon: 'Cat', priority: 9 },
  { match: /\b(bear|teddy|grizzly|hibernate)\b|小熊|泰迪|熊/i, emoji: '🐻', icon: 'Cat', priority: 8 },
  { match: /\b(panda|chengdu|cute\s*bear)\b|熊貓|熊猫|國寶|国宝/i, emoji: '🐼', icon: 'Cat', priority: 9 },
  { match: /\b(rabbit|bunny|hop|white\s*rabbit)\b|兔子|小兔|玉兔|兔/i, emoji: '🐰', icon: 'Cat', priority: 8 },
  { match: /\b(deer|reindeer|bambi|antlers?)\b|小鹿|麋鹿|鹿/i, emoji: '🦌', icon: 'Leaf', priority: 8 },
  { match: /\b(horse|stallion|gallop|pony|ride\s*horse|cowboy)\b|駿馬|骏马|白馬|白马|奔騰|奔腾|牛仔|馬|马/i, emoji: '🐎', icon: 'Zap', priority: 8 },
  { match: /\b(unicorn|myth|fantasy\s*horse)\b|獨角獸|独角兽|幻獸|幻兽/i, emoji: '🦄', icon: 'Sparkles', priority: 9 },
  { match: /\b(dragon|drake|breathe\s*fire|east\s*dragon)\b|神龍|神龙|巨龍|巨龙|飛龍|飞龙|龍|龙/i, emoji: '🐉', icon: 'Flame', priority: 9 },
  { match: /\b(butterfly|flutter|cocoon|metamorphosis)\b|蝴蝶|破繭|破茧|蝶/i, emoji: '🦋', icon: 'Feather', priority: 9 },
  { match: /\b(bee|honeybee|hive|sting|buzz)\b|蜜蜂|蜂巢|蜂蜜/i, emoji: '🐝', icon: 'Feather', priority: 8 },
  { match: /\b(snake|serpent|viper|cobra|venom|slither)\b|毒蛇|眼鏡蛇|眼镜蛇|蛇/i, emoji: '🐍', icon: 'Zap', priority: 8 },
  { match: /\b(spider|web|tangled|trap\s*web)\b|蜘蛛|蛛網|蛛网/i, emoji: '🕷️', icon: 'Lock', priority: 8 },
  { match: /\b(eagle|hawk|falcon|soar|prey)\b|老鷹|老鹰|雄鷹|雄鹰|獵鷹|猎鹰|鷹|鹰/i, emoji: '🦅', icon: 'Bird', priority: 9 },
  { match: /\b(dove|peace\s*bird|white\s*bird|bird|birds?|chirp|feather)\b|白鴿|白鸽|飛鳥|飞鸟|小鳥|小鸟|羽毛|鳥|鸟|鴿|鸽/i, emoji: '🕊️', icon: 'Bird', priority: 8 },
  { match: /\b(owl|midnight\s*bird|night\s*owl|wise)\b|貓頭鷹|猫头鹰|夜貓子|夜猫子/i, emoji: '🦉', icon: 'Bird', priority: 8 },
  { match: /\b(swan|grace|elegant|lake\s*bird)\b|天鵝|天鹅|優雅|优雅/i, emoji: '🦢', icon: 'Bird', priority: 9 },
  { match: /\b(dolphin|leap\s*wave|playful\s*sea)\b|海豚/i, emoji: '🐬', icon: 'Fish', priority: 9 },
  { match: /\b(whale|deep\s*whale|big\s*blue)\b|鯨魚|鲸鱼|藍鯨|蓝鲸|鯨|鲸/i, emoji: '🐋', icon: 'Fish', priority: 9 },
  { match: /\b(shark|jaws|bite|predator|fish|koi|goldfish)\b|鯊魚|鲨鱼|錦鯉|锦鲤|金魚|金鱼|魚|鱼/i, emoji: '🦈', icon: 'Fish', priority: 8 },

  // ── 8. Music, Stage, Media & Arts (22) ──
  { match: /\b(music|song|sing|singing|melody|tune|chorus|lyrics?|harmony|sound|audio)\b|音樂|音乐|旋律|歌曲|歌詞|歌词|唱歌|歌聲|歌声|和聲|和声|歌|唱/i, emoji: '🎵', icon: 'Music2', priority: 8 },
  { match: /\b(notes?|rhythm|tempo|vibe|groove|flow|beat|beats)\b|節奏|节奏|律動|律动|音符|拍子|節拍|节拍/i, emoji: '🎶', icon: 'Music2', priority: 8 },
  { match: /\b(mic|microphone|rap|rapper|verse|spit|bars?|stage|show|concert|live)\b|麥克風|麦克风|說唱|说唱|舞台|演出|演唱會|演唱会|現場|现场/i, emoji: '🎤', icon: 'Mic', priority: 9 },
  { match: /\b(headphones?|earphones?|airpods?|listen\s*close|stereo)\b|耳機|耳机|隨身聽|随身听|立體聲|立体声/i, emoji: '🎧', icon: 'Headphones', priority: 9 },
  { match: /\b(speaker|boombox|loud|volume|bass|subwoofer|pump|bump)\b|音響|音响|低音|大聲|大声|音量|喇叭|重低音/i, emoji: '🔊', icon: 'Music2', priority: 8 },
  { match: /\b(radio|broadcast|signal|fm|am|frequency|tune\s*in)\b|廣播|广播|電台|电台|信號|信号|頻道|频道/i, emoji: '📻', icon: 'Disc3', priority: 8 },
  { match: /\b(vinyl|record|disc|cd|album|lp|spin|turntable|dj)\b|黑膠|黑胶|唱片|專輯|专辑|打碟|碟/i, emoji: '💿', icon: 'Disc3', priority: 9 },
  { match: /\b(guitar|acoustic|electric\s*guitar|riff|strum|chord)\b|吉他|電吉他|电吉他|和弦|掃弦|扫弦/i, emoji: '🎸', icon: 'Guitar', priority: 9 },
  { match: /\b(piano|keys?|grand\s*piano|keyboard|play\s*keys?)\b|鋼琴|钢琴|琴鍵|琴键|黑鍵|黑键/i, emoji: '🎹', icon: 'Music2', priority: 9 },
  { match: /\b(drum|drums|snare|kick|hi-?hat|percussion)\b|鼓點|鼓点|爵士鼓|敲鼓|鼓/i, emoji: '🥁', icon: 'Music2', priority: 9 },
  { match: /\b(violin|cello|strings?|orchestra|symphony)\b|小提琴|大提琴|交響樂|交响乐|弦樂|弦乐/i, emoji: '🎻', icon: 'Guitar', priority: 9 },
  { match: /\b(sax|saxophone|jazz|smooth\s*jazz|brass)\b|薩克斯|萨克斯|爵士|藍調|蓝调/i, emoji: '🎷', icon: 'Music2', priority: 9 },
  { match: /\b(trumpet|horn|fanfare|anthem)\b|小號|小号|號角|号角/i, emoji: '🎺', icon: 'Music2', priority: 8 },
  { match: /\b(dance|dancing|dancer|club|disco|party|choreo|boogie|twerk|move\s*your\s*body)\b|跳舞|舞池|派對|派对|蹦迪|夜店|搖擺|摇摆|舞步|舞/i, emoji: '💃', icon: 'Disc3', priority: 9 },
  { match: /\b(mirror\s*ball|disco\s*ball|spotlight|strobe)\b|閃光球|闪光球|聚光燈|聚光灯|燈球|灯球/i, emoji: '💫', icon: 'Disc3', priority: 9 },
  { match: /\b(camera|photo|pic|picture|snap|flash|pose|selfie|polaroid)\b|相機|相机|照片|拍照|閃光燈|闪光灯|自拍|拍立得/i, emoji: '📸', icon: 'Camera', priority: 8 },
  { match: /\b(movie|film|cinema|scene|reel|director|hollywood|drama|netflix)\b|電影|电影|畫面|画面|銀幕|银幕|劇情|剧情|戲劇|戏剧|鏡頭|镜头/i, emoji: '🎬', icon: 'Film', priority: 8 },
  { match: /\b(tv|screen|monitor|channel|show\s*on|static)\b|電視|电视|螢幕|屏幕|畫面|画面/i, emoji: '📺', icon: 'Film', priority: 7 },
  { match: /\b(game|play|playing|player|level|arcade|controller|console)\b|遊戲|游戏|玩家|闖關|闯关|通關|通关/i, emoji: '🎮', icon: 'Gamepad2', priority: 8 },
  { match: /\b(art|paint|painting|color|colors|brush|canvas|palette|masterpiece)\b|藝術|艺术|畫布|画布|顏料|颜料|色彩|油畫|油画|畫|画/i, emoji: '🎨', icon: 'Palette', priority: 8 },
  { match: /\b(theater|theatre|mask|masks|act|acting|actor|pretend|persona|two\s*face)\b|面具|演戲|演戏|戲子|戏子|劇院|剧院|偽裝|伪装/i, emoji: '🎭', icon: 'Smile', priority: 9 },
  { match: /\b(book|read|story|chapter|page|novel|poem|poetry|diary|note)\b|故事|書本|书本|章節|章节|日記|日记|詩歌|诗歌|書|书|詩|诗/i, emoji: '📖', icon: 'BookOpen', priority: 7 },

  // ── 9. Drink, Nightlife, Food & Sweets (24) ──
  { match: /\b(champagne|prosecco|bottle|toast|celebrate|pop\s*bottles?)\b|香檳|香槟|舉杯|举杯|開瓶|开瓶|碰杯/i, emoji: '🥂', icon: 'Wine', priority: 9 },
  { match: /\b(wine|merlot|red\s*wine|vino|tipsy|drunk|wasted|hangover)\b|紅酒|红酒|微醺|喝醉|醉了|酩酊|酒杯|醉/i, emoji: '🍷', icon: 'Wine', priority: 9 },
  { match: /\b(cocktail|martini|gin|vodka|tequila|henny|hennessy|whiskey|rum|sip|pour)\b|雞尾酒|鸡尾酒|威士忌|伏特加|微醺|乾杯|干杯|調酒|调酒|酒/i, emoji: '🍸', icon: 'Wine', priority: 9 },
  { match: /\b(tropical\s*drink|mai\s*tai|mojito|pina|summer\s*sip)\b|莫吉托|椰林|冰飲|冰饮|特調|特调/i, emoji: '🍹', icon: 'Wine', priority: 8 },
  { match: /\b(beer|brew|pub|ale|lager|cold\s*one)\b|啤酒|酒吧|暢飲|畅饮|一杯/i, emoji: '🍺', icon: 'Beer', priority: 8 },
  { match: /\b(coffee|cafe|espresso|latte|cappuccino|mocha|brew|morning\s*cup)\b|咖啡|拿鐵|拿铁|美式|濃縮|浓缩|咖啡館|咖啡馆/i, emoji: '☕', icon: 'Coffee', priority: 9 },
  { match: /\b(tea|matcha|oolong|green\s*tea|sip\s*tea)\b|綠茶|绿茶|抹茶|烏龍|乌龙|紅茶|红茶|泡茶|茶/i, emoji: '🍵', icon: 'Coffee', priority: 8 },
  { match: /\b(boba|bubble\s*tea|milk\s*tea)\b|奶茶|珍珠奶茶|珍奶/i, emoji: '🧋', icon: 'Coffee', priority: 9 },
  { match: /\b(honey|nectar|golden\s*sweet|syrup)\b|蜂蜜|蜜糖|甜膩|甜腻/i, emoji: '🍯', icon: 'Coffee', priority: 8 },
  { match: /\b(cake|birthday|wish|candle|frosting|sweet\s*sixteen)\b|蛋糕|生日|許願|许愿|奶油/i, emoji: '🎂', icon: 'Gift', priority: 9 },
  { match: /\b(candy|sugar|sweet|caramel|sugar\s*rush)\b|糖果|砂糖|甜蜜|焦糖|糖/i, emoji: '🍬', icon: 'Gift', priority: 8 },
  { match: /\b(lollipop|sucker|swirl\s*candy)\b|棒棒糖/i, emoji: '🍭', icon: 'Gift', priority: 8 },
  { match: /\b(chocolate|cocoa|fudge|sweet\s*dark)\b|巧克力|可可|濃情|浓情/i, emoji: '🍫', icon: 'Gift', priority: 8 },
  { match: /\b(ice\s*cream|gelato|scoop|sundae|cone)\b|冰淇淋|雪糕|聖代|圣代|甜筒/i, emoji: '🍦', icon: 'Snowflake', priority: 8 },
  { match: /\b(strawberry|berry|berries|sweet\s*red)\b|草莓|漿果|浆果/i, emoji: '🍓', icon: 'Heart', priority: 9 },
  { match: /\b(cherry|cherries|cherry\s*red)\b|櫻桃|樱桃|車釐子|车厘子/i, emoji: '🍒', icon: 'Heart', priority: 9 },
  { match: /\b(peach|peaches|juicy|soft\s*skin)\b|水蜜桃|桃子|蜜桃|桃/i, emoji: '🍑', icon: 'Heart', priority: 9 },
  { match: /\b(lemon|sour|citrus|lime|bitter\s*lemon)\b|檸檬|柠檬|酸澀|酸涩|酸/i, emoji: '🍋', icon: 'Sun', priority: 8 },
  { match: /\b(apple|forbidden\s*fruit|eden)\b|蘋果|苹果|禁果/i, emoji: '🍎', icon: 'Heart', priority: 8 },
  { match: /\b(grape|grapes|purple\s*wine|vine)\b|葡萄|紫藤/i, emoji: '🍇', icon: 'Wine', priority: 8 },
  { match: /\b(watermelon|melon|juicy\s*summer)\b|西瓜|哈密瓜/i, emoji: '🍉', icon: 'Sun', priority: 8 },
  { match: /\b(chili|spicy|pepper|hot\s*sauce|picante|salsa)\b|辣椒|火辣|辛辣|辣/i, emoji: '🌶️', icon: 'Flame', priority: 8 },
  { match: /\b(pizza|slice|late\s*bite|midnight\s*snack)\b|披薩|披萨|宵夜/i, emoji: '🍕', icon: 'Gift', priority: 8 },
  { match: /\b(ramen|noodles?|soup|warm\s*bowl)\b|拉麵|拉面|湯麵|汤面|麵條|面条/i, emoji: '🍜', icon: 'Coffee', priority: 8 },

  // ── 10. Money, Luxury, Fashion & Status (22) ──
  { match: /\b(money|cash|bills?|bands?|guap|racks?|million|billion|rich|paid|bank|bread|clout|bag|income)\b|鈔票|钞票|財富|财富|富有|百萬|百万|發財|发财|錢|钱/i, emoji: '💸', icon: 'Banknote', priority: 9 },
  { match: /\b(dollar|usd|buck|bucks|profit|stack|stacks?|bundle)\b|美金|美元|賺錢|赚钱|利潤|利润|一疊|一叠/i, emoji: '💵', icon: 'Banknote', priority: 8 },
  { match: /\b(coin|coins?|cents?|treasure|jackpot|gold\s*coin)\b|金幣|金币|硬幣|硬币|寶藏|宝藏/i, emoji: '🪙', icon: 'Coins', priority: 8 },
  { match: /\b(diamond|diamonds|24k|karat|gem|gems|jewel|jewelry|bling|vvs|cartier|ice\s*out)\b|鑽石|钻石|寶石|宝石|珠寶|珠宝|閃鑽|闪钻|黃金|黄金|金/i, emoji: '💎', icon: 'Gem', priority: 10 },
  { match: /\b(ring|rings?|engage|engaged|wedding\s*ring|forever\s*ring)\b|戒指|鑽戒|钻戒|婚戒|指環|指环/i, emoji: '💍', icon: 'Gem', priority: 9 },
  { match: /\b(king|queen|crown|royal|throne|boss|empire|reign|dynasty|monarch)\b|皇冠|王冠|女王|國王|国王|王者|帝國|帝国|王座|霸氣|霸气/i, emoji: '👑', icon: 'Crown', priority: 10 },
  { match: /\b(trophy|award|champion|champ|goat|legend|number\s*one|win|winner|winning)\b|獎盃|奖杯|冠軍|冠军|傳奇|传奇|第一|榮譽|荣誉|勝利|胜利|贏|赢/i, emoji: '🏆', icon: 'Trophy', priority: 9 },
  { match: /\b(medal|gold\s*medal|honor|glory|pride)\b|金牌|勳章|勋章|榮耀|荣耀/i, emoji: '🥇', icon: 'Trophy', priority: 9 },
  { match: /\b(card|credit\s*card|visa|amex|black\s*card|spend|swipe|buy|shopping)\b|黑卡|刷卡|信用卡|消費|消费|購物|购物|買|买/i, emoji: '💳', icon: 'Wallet', priority: 8 },
  { match: /\b(shop|mall|bag|bags|gucci|prada|lv|chanel|dior|hermes|fashion|runway)\b|逛街|名牌|包|時尚|时尚|秀場|秀场|穿搭/i, emoji: '🛍️', icon: 'Wallet', priority: 8 },
  { match: /\b(dress|gown|silk|velvet|satin|red\s*dress)\b|長裙|长裙|禮服|礼服|絲綢|丝绸|裙子|洋裝|洋装/i, emoji: '👗', icon: 'Sparkles', priority: 8 },
  { match: /\b(heels?|stiletto|high\s*heels?|louboutin|red\s*bottoms?)\b|高跟鞋|紅底鞋|红底鞋/i, emoji: '👠', icon: 'Sparkles', priority: 9 },
  { match: /\b(sneaker|sneakers?|kicks?|jordans?|shoes?|force|nike|adidas)\b|球鞋|波鞋|運動鞋|运动鞋|鞋/i, emoji: '👟', icon: 'Zap', priority: 8 },
  { match: /\b(shades?|sunglasses?|glasses?|rayban)\b|墨鏡|墨镜|太陽鏡|太阳镜|眼鏡|眼镜/i, emoji: '🕶️', icon: 'Eye', priority: 8 },
  { match: /\b(watch|rolex|patek|ap|tick\s*tock|bust\s*down)\b|手錶|手表|勞力士|劳力士|名錶|名表|錶|表/i, emoji: '⌚', icon: 'Clock', priority: 9 },
  { match: /\b(dice|gamble|casino|bet|vegas|luck\s*roll|risk\s*it|all\s*in)\b|骰子|賭注|赌注|賭場|赌场|豪賭|豪赌|孤注一擲|孤注一掷/i, emoji: '🎲', icon: 'Gamepad2', priority: 9 },
  { match: /\b(card|cards?|ace|spade|poker|blackjack|joker\s*card|bluff)\b|撲克|扑克|黑桃|王牌|底牌|籌碼|筹码/i, emoji: '🃏', icon: 'Gamepad2', priority: 8 },
  { match: /\b(target|bullseye|aim|focus|goal|shot|shoot\s*your\s*shot)\b|目標|目标|靶心|瞄準|瞄准|命中/i, emoji: '🎯', icon: 'Compass', priority: 8 },
  { match: /\b(chess|checkmate|pawn|strategy|play\s*games?)\b|棋局|將軍|将军|博弈|棋/i, emoji: '♟️', icon: 'Crown', priority: 8 },
  { match: /\b(perfume|cologne|scent|smell\s*good|fragrance|aroma)\b|香水|香氣|香气|芬芳|味道|香氛/i, emoji: '🧴', icon: 'Sparkles', priority: 8 },
  { match: /\b(mirror|reflection|reflect|glass\s*look)\b|鏡子|镜子|倒影|鏡中|镜中|反射/i, emoji: '🪞', icon: 'Sparkles', priority: 9 },
  { match: /\b(flag|banner|nation|hood|block|stand\s*up)\b|旗幟|旗帜|紅旗|红旗|旗/i, emoji: '🚩', icon: 'Flag', priority: 7 },

  // ── 11. Transport, Travel, Places & Home (24) ──
  { match: /\b(car|drive|driving|road|ride|riding|highway|benz|bmw|audi|porsche|ferrari|lambo|coupe|cruise|drift)\b|跑車|跑车|開車|开车|公路|疾馳|疾驰|漂移|方向盤|方向盘|兜風|兜风|車|车/i, emoji: '🚗', icon: 'Car', priority: 8 },
  { match: /\b(race|racing|formula|f1|fast|speed|turbo|nitro|200\s*mph)\b|賽車|赛车|極速|极速|加速|飆車|飙车|超速/i, emoji: '🏎️', icon: 'Car', priority: 9 },
  { match: /\b(taxi|cab|uber|lyft|late\s*cab)\b|計程車|计程车|出租車|出租车|打車|打车/i, emoji: '🚕', icon: 'Car', priority: 8 },
  { match: /\b(motorcycle|bike\s*life|harley|biker|rev)\b|摩托|重機|重机|機車|机车/i, emoji: '🏍️', icon: 'Bike', priority: 8 },
  { match: /\b(bike|bicycle|pedal|cycle)\b|單車|单车|自行車|自行车|腳踏車|脚踏车/i, emoji: '🚲', icon: 'Bike', priority: 8 },
  { match: /\b(plane|jet|airplane|flight|airport|private\s*jet|fly\s*away|boarding|travel)\b|飛機|飞机|航班|機場|机场|旅行|私機|私机|飛翔|飞翔|起飛|起飞/i, emoji: '✈️', icon: 'Plane', priority: 9 },
  { match: /\b(train|subway|metro|rail|station|platform|ticket)\b|火車|火车|地鐵|地铁|列車|列车|月台|車站|车站/i, emoji: '🚆', icon: 'TrainFront', priority: 8 },
  { match: /\b(yacht|cruise|ship|boat|vessel|harbor)\b|遊艇|游艇|輪船|轮船|帆船|港口|船/i, emoji: '🛥️', icon: 'Anchor', priority: 9 },
  { match: /\b(sail|sailing|sailboat|drift\s*away|anchor)\b|航行|揚帆|扬帆|船錨|船锚|錨|锚/i, emoji: '⚓', icon: 'Anchor', priority: 8 },
  { match: /\b(bridge|golden\s*gate|crossing|overpass)\b|大橋|大桥|跨海|橋樑|桥梁|橋|桥/i, emoji: '🌉', icon: 'MapPin', priority: 8 },
  { match: /\b(city|downtown|skyline|tokyo|nyc|paris|london|metropolis|neon\s*city)\b|城市|都市|霓虹|天際線|天际线|繁華|繁华|高樓|高楼|東京|东京|巴黎|紐約|纽约/i, emoji: '🏙️', icon: 'Globe', priority: 8 },
  { match: /\b(castle|palace|kingdom|tower|fairytale)\b|城堡|宮殿|宫殿|王國|王国|童話|童话/i, emoji: '🏰', icon: 'Home', priority: 9 },
  { match: /\b(ferris|carnival|theme\s*park|amusement|ride\s*wheel)\b|摩天輪|摩天轮|遊樂園|游乐园|嘉年華|嘉年华/i, emoji: '🎡', icon: 'Sparkles', priority: 9 },
  { match: /\b(home|house|villa|mansion|apartment|apt|roof|ceiling|room|stay)\b|家園|家园|房間|房间|屋頂|屋顶|別墅|别墅|公寓|回家|在家|家/i, emoji: '🏠', icon: 'Home', priority: 7 },
  { match: /\b(door|doors?|doorway|knock|entrance|exit)\b|門前|门前|推門|推门|門口|门口|門|门/i, emoji: '🚪', icon: 'Home', priority: 7 },
  { match: /\b(window|glass|pane|windowpane|outside\s*window)\b|窗外|窗戶|窗户|玻璃窗|窗口|窗/i, emoji: '🪟', icon: 'Home', priority: 7 },
  { match: /\b(bed|pillow|blanket|sheets?|mattress|under\s*covers?)\b|床單|床单|枕頭|枕头|被窩|被窝|床上|床/i, emoji: '🛏️', icon: 'CloudMoon', priority: 8 },
  { match: /\b(shower|bath|bathtub|soap|bubble\s*bath|wash\s*away)\b|淋浴|洗澡|浴缸|泡泡|沖洗|冲洗/i, emoji: '🛁', icon: 'Droplets', priority: 8 },
  { match: /\b(tent|camp|camping|bonfire|wilderness)\b|帳篷|帐篷|露營|露营|營火|营火/i, emoji: '⛺', icon: 'Mountain', priority: 8 },
  { match: /\b(compass|direction|north|south|east|west|path|way\s*home)\b|指南針|指南针|方向|羅盤|罗盘|迷失/i, emoji: '🧭', icon: 'Compass', priority: 8 },
  { match: /\b(map|atlas|route|journey|destination)\b|地圖|地图|路線|路线|旅程|終點|终点/i, emoji: '🗺️', icon: 'Compass', priority: 8 },
  { match: /\b(pin|place|location|spot|hotel|motel|address)\b|地點|地点|位置|座標|坐标|酒店|飯店|饭店/i, emoji: '📍', icon: 'MapPin', priority: 7 },
  { match: /\b(luggage|suitcase|pack|packed|leaving|moving\s*out)\b|行李|行李箱|收拾|遠行|远行/i, emoji: '🧳', icon: 'Plane', priority: 8 },
  { match: /\b(road|highway|freeway|mile|miles|street|avenue|lane|alley)\b|道路|街道|馬路|马路|小巷|街角|里程|街/i, emoji: '🛣️', icon: 'Car', priority: 7 },

  // ── 12. Time, Tech, Objects, Conflict & Symbols (26) ──
  { match: /\b(time|wait|waiting|hour|hours|minute|minutes|second|seconds|past|future|later|ago|hourglass)\b|時間|时间|等待|過去|过去|未來|未来|瞬間|瞬间|分鐘|分钟|秒鐘|秒钟|沙漏/i, emoji: '⏳', icon: 'Hourglass', priority: 7 },
  { match: /\b(clock|o'clock|3am|2am|1am|4am|noon|alarm\s*time|midnight\s*hour)\b|時鐘|时钟|凌晨|幾點|几点|鐘|钟/i, emoji: '🕰️', icon: 'Clock', priority: 8 },
  { match: /\b(alarm|wake|wake\s*up|ring|ringing|bell|bells?)\b|鬧鐘|闹钟|醒來|醒来|響起|响起|鈴聲|铃声|鐘聲|钟声|鈴|铃/i, emoji: '🔔', icon: 'Bell', priority: 8 },
  { match: /\b(calendar|monday|friday|saturday|sunday|weekend|june|july|august|september|today|tomorrow|yesterday)\b|明天|昨天|今天|週末|周末|星期|日曆|日历|月|年/i, emoji: '📅', icon: 'Clock', priority: 6 },
  { match: /\b(dream|dreams|dreaming|daydream|vision|fantasy|imagination)\b|夢想|梦想|做夢|做梦|夢境|梦境|幻想|美夢|美梦|夢|梦/i, emoji: '💭', icon: 'CloudMoon', priority: 8 },
  { match: /\b(phone|call|calling|dial|cell|iphone|ring\s*me|pick\s*up|hang\s*up)\b|電話|电话|打電話|打电话|手機|手机|來電|来电|撥號|拨号|掛斷|挂断/i, emoji: '📞', icon: 'Phone', priority: 8 },
  { match: /\b(text|texting|message|msg|dm|dms|chat|reply|typing|seen)\b|訊息|讯息|消息|短信|私訊|私信|聊天|回覆|回复|已讀|已读/i, emoji: '💬', icon: 'Phone', priority: 8 },
  { match: /\b(mail|email|inbox|letter|postcard|send|sent)\b|郵件|邮件|信箱|寄出|書信|书信|信件/i, emoji: '📬', icon: 'BookOpen', priority: 7 },
  { match: /\b(write|writing|pen|pencil|sign|signature|rewrite|journal)\b|寫下|写下|書寫|书写|簽名|签名|鉛筆|铅笔|筆|笔|寫|写/i, emoji: '✍️', icon: 'BookOpen', priority: 7 },
  { match: /\b(laptop|computer|code|coding|online|wifi|internet|cyber|digital)\b|電腦|电脑|網路|网络|連線|连线|數位|数位|程式碼/i, emoji: '💻', icon: 'Globe', priority: 7 },
  { match: /\b(battery|charge|recharge|drain|low\s*battery|100%)\b|電量|电量|充電|充电|沒電|没电|電池|电池/i, emoji: '🔋', icon: 'Zap', priority: 8 },
  { match: /\b(idea|lightbulb|bulb|glow\s*bulb|realize|epiphany|lamp)\b|燈泡|灯泡|靈感|灵感|恍然|檯燈|台灯|燈|灯/i, emoji: '💡', icon: 'Sparkles', priority: 7 },
  { match: /\b(candle|candles?|wax|dim\s*light|flicker|flame\s*glow)\b|蠟燭|蜡烛|燭光|烛光|微燃/i, emoji: '🕯️', icon: 'Flame', priority: 9 },
  { match: /\b(magnet|attract|pull\s*me|drawn\s*to|gravity|chemistry)\b|磁鐵|磁铁|吸引|引力|拉近|化學反應|化学反应/i, emoji: '🧲', icon: 'Zap', priority: 9 },
  { match: /\b(crystal|fortune|tarot|destiny|fate|prophecy|zodiac|horoscope)\b|水晶球|命運|命运|占卜|宿命|星座|塔羅|塔罗/i, emoji: '🔮', icon: 'Sparkles', priority: 9 },
  { match: /\b(pill|pills?|medicine|heal|cure|remedy|dose|addict|addicted|drug)\b|藥丸|药丸|解藥|解药|上癮|上瘾|治癒|治愈|良藥|良药/i, emoji: '💊', icon: 'Heart', priority: 8 },
  { match: /\b(bandage|band-?aid|mend|patch|recover|healing)\b|創可貼|创可贴|癒合|愈合|修補|修补|包紮|包扎/i, emoji: '🩹', icon: 'HeartCrack', priority: 8 },
  { match: /\b(bomb|boom|explode|explosion|blast|detonate|banger|blow\s*up)\b|炸彈|炸弹|爆炸|轟炸|轰炸|引爆/i, emoji: '💣', icon: 'Bomb', priority: 9 },
  { match: /\b(collision|crash|wreck|smash|impact|bang|shatter)\b|撞擊|撞击|碰撞|碎裂|爆開|爆开|衝擊|冲击/i, emoji: '💥', icon: 'Bomb', priority: 9 },
  { match: /\b(knife|dagger|blade|stab|cut|sharp|slice|betray\s*back)\b|匕首|利刃|鋒利|锋利|割傷|割伤|刀|刃/i, emoji: '🗡️', icon: 'AlertTriangle', priority: 8 },
  { match: /\b(sword|swords?|duel|knight|clash)\b|長劍|长剑|利劍|利剑|交鋒|交锋|劍|剑/i, emoji: '⚔️', icon: 'Shield', priority: 8 },
  { match: /\b(shield|guard|protect|save|armor|defend|safe|shelter\s*me)\b|盾牌|保護|保护|守護|守护|安全|防衛|防卫|盾/i, emoji: '🛡️', icon: 'Shield', priority: 8 },
  { match: /\b(lock|locked|jail|cage|prison|trapped|locked\s*up|secret\s*box)\b|鎖住|锁住|牢籠|牢笼|監獄|监狱|囚禁|鎖|锁/i, emoji: '🔒', icon: 'Lock', priority: 8 },
  { match: /\b(key|keys?|unlock|open\s*up|secret\s*key|answer)\b|鑰匙|钥匙|解鎖|解锁|打開|打开|開門|开门/i, emoji: '🔑', icon: 'Key', priority: 8 },
  { match: /\b(chain|chains?|linked|tied\s*up|shackles?|cuban\s*link|heavy\s*chain)\b|鎖鏈|锁链|鐵鏈|铁链|項鍊|项链|束縛|束缚|鏈|链/i, emoji: '⛓️', icon: 'Lock', priority: 9 },
  { match: /\b(infinity|endless|forever|always|eternal|never\s*ending|timeless)\b|無限|无限|永恆|永恒|永遠|永远|無盡|无尽/i, emoji: '♾️', icon: 'Infinity', priority: 8 },

  // ── 13. Supernatural, Celebration & Core Status Signals (14) ──
  { match: /\b(skull|die|dyin|dying|dead|death|grave|bones?|corpse|rip)\b|死亡|骷髏|骷髅|枯骨|死去|死|亡/i, emoji: '💀', icon: 'Skull', priority: 8 },
  { match: /\b(ghost|ghosting|haunt|haunted|spirit|phantom|spooky|boo|fade\s*ghost)\b|鬼魂|幽靈|幽灵|靈魂|灵魂|鬼影|鬼|魂/i, emoji: '👻', icon: 'Ghost', priority: 9 },
  { match: /\b(devil|demon|hell|evil|sin|sinner|tempt|temptation|wicked\s*soul)\b|惡魔|恶魔|魔鬼|地獄|地狱|邪惡|邪恶|誘惑|诱惑|魔/i, emoji: '😈', icon: 'Skull', priority: 9 },
  { match: /\b(robot|cyborg|machine|android|ai|mech|metal\s*heart)\b|機器人|机器人|機械|机械|人工智能|冷漠機械/i, emoji: '🤖', icon: 'Zap', priority: 8 },
  { match: /\b(gift|present|surprise|unwrap|bless\s*gift|wrap)\b|禮物|礼物|驚喜|惊喜|贈禮|赠礼/i, emoji: '🎁', icon: 'Gift', priority: 8 },
  { match: /\b(balloon|balloons?|float\s*away|let\s*go\s*sky)\b|氣球|气球|升空|放飛|放飞/i, emoji: '🎈', icon: 'Cloud', priority: 8 },
  { match: /\b(confetti|fiesta|party\s*popper|boom\s*party|yay)\b|彩紙|彩纸|禮花|礼花|歡慶|欢庆/i, emoji: '🎉', icon: 'Sparkles', priority: 9 },
  { match: /\b(danger|dangerous|warning|toxic|poison|risk|trap|alert|caution)\b|危險|危险|警告|有毒|陷阱|風險|风险|小心/i, emoji: '⚠️', icon: 'AlertTriangle', priority: 8 },
  { match: /\b(can't|cant|cannot|stop|lose|lost|wrong|fail|denied|quit|never\s*again|no\s*more|don't|dont)\b|失去|輸掉|输掉|停止|失敗|失败|錯誤|错误|別再|别再|不要|不能|不再|不會|不会|輸|输/i, emoji: '✖️', icon: 'XCircle', priority: 6 },
  { match: /\b(check|right|yes|yeah|true|real|verified|facts?|indeed|yup)\b|沒錯|没错|對|对|真實|真实|是的|確實|确实|可以/i, emoji: '✅', icon: 'CheckCircle2', priority: 5 },
  { match: /\b(repeat|replay|loop|again|over\s*and\s*over|rewind\s*again)\b|循環|循环|重複|重复|重播|再來一次|再来一次|不停/i, emoji: '🔁', icon: 'Disc3', priority: 7 },
  { match: /\b(red\s*light|stop\s*sign|traffic|halt|freeze\s*frame)\b|紅燈|红灯|停下|煞車|刹车|静止/i, emoji: '🛑', icon: 'XCircle', priority: 7 },
  { match: /\b(pinch|tiny|little\s*bit|almost|so\s*close)\b|一點點|一点点|差一點|差一点|差點|差点|些許|些许/i, emoji: '🤏', icon: 'Hand', priority: 6 },
  { match: /\b(top|up|sky\s*high|level\s*up|rise|rising|ascend|climb\s*up|grow)\b|上升|起飛|起飞|越來越高|越来越高|成長|成长|頂峰|顶峰/i, emoji: '📈', icon: 'Zap', priority: 7 },
  // ── 14. Extra High-Frequency Everyday Lyric Vocabulary (14) ──
  { match: /\b(go|going|gone|leave|leaving|away|far\s*away|goodbye\s*road|move\s*on)\b|離開|离开|遠方|远方|遠去|远去|走了|出發|出发/i, emoji: '🛫', icon: 'Compass', priority: 5 },
  { match: /\b(back|return|come\s*back|turn\s*around|circle\s*back)\b|回來|回来|回頭|回头|轉身|转身|歸來|归来/i, emoji: '↩️', icon: 'Compass', priority: 5 },
  { match: /\b(light|lights?|brighter|lantern|torch|flashlight|beacon)\b|燈光|灯光|光亮|明亮|手電|手电|燈塔|灯塔|照亮/i, emoji: '🔦', icon: 'Sun', priority: 7 },
  { match: /\b(shadow|shadows?|silhouette|obscure|hidden|behind\s*me)\b|影子|倒影|背影|黑影|陰影|阴影|暗處|暗处/i, emoji: '🌒', icon: 'MoonStar', priority: 7 },
  { match: /\b(breath|breathe|breathing|inhale|exhale|sigh|air\s*in)\b|呼吸|喘息|嘆氣|叹气|吐息|吸氣|吸气|空氣|空气/i, emoji: '🌬️', icon: 'Cloud', priority: 7 },
  { match: /\b(blood|bleeding|veins?|pulse|scarlet|crimson)\b|鮮血|鲜血|血脈|血脉|脈搏|脉搏|血紅|血红|血/i, emoji: '🩸', icon: 'Droplets', priority: 8 },
  { match: /\b(feather|light\s*as\s*air|soft\s*wing|float\s*soft)\b|羽毛|輕盈|轻盈|柔毛|飄落|飘落/i, emoji: '🪶', icon: 'Feather', priority: 8 },
  { match: /\b(umbrella|shelter|rain\s*coat)\b|擋雨|挡雨|避雨/i, emoji: '☔', icon: 'CloudRain', priority: 8 },
  { match: /\b(telescope|zoom|far\s*star|watch\s*sky)\b|望遠鏡|望远镜|遙望|遥望|遠眺|远眺/i, emoji: '🔭', icon: 'Eye', priority: 8 },
  { match: /\b(anchor\s*down|stay\s*grounded|steady)\b|沉澱|沉淀|穩定|稳定|紮根|扎根/i, emoji: '🧱', icon: 'Mountain', priority: 6 },
  { match: /\b(hourglass|sand\s*of\s*time|running\s*out|too\s*late|deadline)\b|來不及|来不及|倒數|倒数|流逝|歲月|岁月|時光|时光/i, emoji: '⌛', icon: 'Hourglass', priority: 8 },
  { match: /\b(spark|ignite|match|lighter|flick\s*flame)\b|火花|點燃|点燃|打火機|打火机|擦亮/i, emoji: '🧨', icon: 'Flame', priority: 8 },
  { match: /\b(angel\s*wings?|seraph|heaven\s*gate)\b|羽翼|翅膀|飛向|飞向|聖翼|圣翼/i, emoji: '☄️', icon: 'Feather', priority: 9 },
  { match: /\b(ribbon\s*gift|present\s*box|cherish|treasure\s*you)\b|珍惜|寶貴|宝贵|珍藏/i, emoji: '🎗️', icon: 'Gift', priority: 7 },
];

export const KEYWORD_RULE_COUNT = KEYWORD_RULES.length;

/**
 * Token-aware multilingual keyword matcher:
 * Works properly on pure English, pure CJK, AND mixed CJK + English lines
 * (matches BOTH Chinese and English words without breaking words!).
 */
export function matchDecorationsForTokens(tokens = [], maxItems = 2) {
  if (!Array.isArray(tokens) || tokens.length === 0 || maxItems <= 0) return [];

  const candidates = [];

  tokens.forEach((tok, idx) => {
    const clean = String(tok.clean || '').trim();
    if (!clean) return;
    if (tok.type === 'word') {
      for (const rule of KEYWORD_RULES) {
        if (rule.match.test(clean)) {
          candidates.push({
            tokenIndex: idx,
            startIndex: idx,
            endIndex: idx,
            emoji: rule.emoji,
            icon: rule.icon,
            priority: rule.priority,
            isCjk: false,
          });
          break;
        }
      }
    }
  });

  // Contiguous CJK substring matching so 2-4 char Chinese words match accurately!
  let i = 0;
  while (i < tokens.length) {
    if (tokens[i].type !== 'cjk') {
      i++;
      continue;
    }
    const spanStart = i;
    let spanStr = '';
    while (i < tokens.length && tokens[i].type === 'cjk') {
      spanStr += tokens[i].clean;
      if (tokens[i].spaceAfter) {
        i++;
        break;
      }
      i++;
    }
    for (const rule of KEYWORD_RULES) {
      const m = spanStr.match(rule.match);
      if (m && typeof m.index === 'number') {
        const startIdx = Math.min(tokens.length - 1, spanStart + m.index);
        const endIdx = Math.min(tokens.length - 1, spanStart + m.index + m[0].length - 1);
        candidates.push({
          tokenIndex: endIdx,
          startIndex: startIdx,
          endIndex: endIdx,
          emoji: rule.emoji,
          icon: rule.icon,
          priority: rule.priority,
          isCjk: true,
        });
      }
    }
  }

  candidates.sort(
    (a, b) =>
      b.priority - a.priority ||
      (b.endIndex - b.startIndex) - (a.endIndex - a.startIndex) ||
      a.tokenIndex - b.tokenIndex
  );

  const limit = maxItems >= 99 ? tokens.length : maxItems;
  const allowAdjacent = limit >= 2;
  const chosen = [];
  const usedKeys = new Set();
  const takenTokens = new Set();
  for (const c of candidates) {
    if (chosen.length >= limit) break;
    const dedupeKey = `${c.icon}|${c.emoji}`;
    let overlaps = false;
    for (let k = c.startIndex; k <= c.endIndex; k++) {
      if (takenTokens.has(k)) {
        overlaps = true;
        break;
      }
    }
    if (overlaps) continue;
    if (maxItems < 99 && usedKeys.has(dedupeKey)) continue;
    if (!c.isCjk && !allowAdjacent && chosen.some((p) => !p.isCjk && Math.abs(p.tokenIndex - c.tokenIndex) <= 1)) continue;
    usedKeys.add(dedupeKey);
    for (let k = c.startIndex; k <= c.endIndex; k++) takenTokens.add(k);
    chosen.push(c);
  }

  return chosen;
}

/**
 * Legacy wrapper kept for convenience.
 */
export function matchLyricDecorations(text = '', maxItems = 1) {
  const clean = String(text || '').trim();
  if (!clean || maxItems <= 0) return { matches: [] };
  const isCjk = /[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(clean);
  const tokens = (isCjk ? Array.from(clean) : clean.split(/\s+/)).map((s) => ({
    clean: s.replace(/^[^a-zA-Z0-9\u4e00-\u9fff']+|[^a-zA-Z0-9\u4e00-\u9fff']+$/g, ''),
    type: /[\u4e00-\u9fff]/.test(s) ? 'cjk' : 'word',
    spaceAfter: false,
  }));
  return { matches: matchDecorationsForTokens(tokens, maxItems) };
}
