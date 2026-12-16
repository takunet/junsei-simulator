/* Everyday life in Onomichi. Original dialogue and vector art, no external assets.
   Only explicit purchases debit the wallet. Meetings use the hub's existing
   clock; the optional calendar and residents never consume the game's RNG. */
(() => {
  'use strict';

  const isFreeFood=()=>window.__JUN_CORE?.mode==='free';
  const MORNING_COOK=1, EVENING_COOK=2, ALL_COOK=MORNING_COOK|EVENING_COOK;
  const kitchen=isFreeFood()?window.__JUN_KITCHEN:null;
  const letters=isFreeFood()?window.__JUN_LETTERS:null;
  const originalPantry = [
    {id:'rice', name:'炊きたてご飯', unit:'一膳', price:120, color:'#fff3d1'},
    {id:'egg', name:'たまご', unit:'二個', price:90, color:'#ffc781'},
    {id:'lemon', name:'瀬戸田レモン', unit:'一個', price:150, color:'#fbe564'},
    {id:'greens', name:'わけぎ', unit:'一束', price:110, color:'#84d7ad'}
  ];
  const pantry=[...originalPantry,...(kitchen?.foods||[])];
  const oldKinds=originalPantry.length;
  // Game balance only: these are not real-world food storage recommendations.
  // All three counters divide the same point budget, so changing shelves
  // cannot erase elapsed use-by time or extend freshness by rounding.
  const storageLabels={room:'常温',chill:'冷蔵',freeze:'冷凍'};
  const shelfLife=[
    {room:1,chill:2,freeze:14},
    {room:2,chill:7,freeze:14},
    {room:4,chill:9,freeze:18},
    {room:1,chill:3,freeze:12},...(kitchen?.foods||[]).map(food=>food.shelf)
  ];
  const freshness=2520;
  const costPerDay=(kind,mode)=>freshness/shelfLife[kind][mode];
  const lifeAt=(lot,day)=>lot.remaining-(day-lot.at)*costPerDay(lot.kind,lot.mode);
  const expires=(lot,mode=lot.mode,day=lot.at)=>day+Math.ceil(lifeAt(lot,day)/costPerDay(lot.kind,mode))-1;
  const recipes = [
    {name:'ふわとろ玉子丼', needs:[0,1], hp:9, note:'湯気の向こうで、渡し船の汽笛が鳴った。'},
    {name:'わけぎの玉子焼き', needs:[1,3], hp:8, note:'刻んだわけぎの香りが、狭い台所に広がる。'},
    {name:'港のレモン焼き', needs:[2], fish:true, hp:19, note:'焼きたてにレモンをひと搾り。皮まで香ばしい。'},
    {name:'漁師のまかない飯', needs:[0,3], fish:true, hp:22, note:'身をほぐしてご飯に混ぜた。最後はお茶漬けに。'}
  ];
  const goods = [
    {name:'レモンの鉢植え', price:480, hint:'朝の光がよく似合う。'},
    {name:'硝子ランプ', price:780, hint:'夕方から橙色に灯る。'},
    {name:'古い木の本棚', price:980, hint:'本の背表紙を色順に並べよう。'},
    {name:'帆布の一人掛け', price:1450, hint:'船の帆で作った椅子。'}
  ];
  // Original food and furniture button IDs retain 0–7 in both modes.
  const foodKey=kind=>kind<oldKinds?kind:100+kind;
  const offers=new Map([
    ...pantry.map((item,kind)=>[foodKey(kind),{item,kind}]),
    ...goods.map((item,slot)=>[oldKinds+slot,{item,slot}])
  ]);
  const zones = ['壁ぎわ','窓辺','入口側'];
  const rooms = { kitchen:'坂の上の自宅｜台所', room:'坂の上の自宅｜模様替え', contacts:'スマホ｜ご近所便り', store:'ハローズ｜食品売場' };
  const placeName = {
    locQuay:'海岸通り', locHalows:'ハローズ前', locHome:'坂の上', locUniv:'大学前',
    locKoban:'交番前', locCareer:'駅裏の通り', locCenter:'ゲームセンター前'
  };
  const neighborhoods = { harbor:'港と駅', market:'商店街', hillside:'坂と大学' };
  // IDs are stored in the save. The original three also retain their old
  // numeric indices for the existing diary, furniture and compatibility.
  const legacyPeople = 3;
  const people = [
    {
      id:'mio', name:'澪', age:29, group:'harbor', trait:'潮と小さな変化によく気づく', hairStyle:'bob', accessory:'satchel', alt:['今日の潮はどう？','風が東に変わったね。桟橋のロープは、朝より半分ほど上がってる。'], memory:'潮の話の続き、今度は満ちる時刻も見てみようね。', work:'渡船場の案内係', top:[.17,.52,.66], hair:[.19,.15,.13], tint:'#95dce3',
      route:['locQuay','locHalows','locQuay','locHome',null], gift:'渡し船の写真',
      hello:['渡し船の始発、今日はミカンも見送りに来たよ。','朝の港、船が通ると光がまっぷたつになるんよ。','今度、向島側から尾道の灯りを見に行こう。'],
      reply:['ミカン、元気にしてる？','いいな。どこから見える？','向島、行ってみたい！','毎日眺めてるよ。'],
      answer:['元気よ。白いひげに葉っぱが一枚、くっついとった。','駅の前のベンチに座ってみて。はっきり見えるよ。','あの小さな渡船で、すぐなんよ。','部屋に海がもう一つあるね。'], after:'じゃ、また港で。写真も飾ってくれた？',
      story:['ロープの結び方を教わった。ほどく方がむずかしい。','澪とミカンの足跡をたどった。行き先はいつものベンチ。','「これ、初めて一人で案内できた日の船よ」澪が写真をくれた。']
    },
    {
      id:'makoto', name:'誠', age:58, group:'market', trait:'世話好きで、野菜の話は止まらない', hairStyle:'cropped', accessory:'apron', alt:['昔の商店街の話を聞かせて','昔は夕方になると豆腐屋のラッパが裏通りまで聞こえたもんじゃ。'], memory:'豆腐屋の話をした晩、古いラッパの図柄を箱の底に見つけたよ。', work:'商店街の青果店主', top:[.65,.35,.17], hair:[.47,.45,.45], tint:'#ffc787',
      route:['locHalows','locHome','locQuay',null,null], gift:'レモン畑の絵はがき',
      hello:['気をつけてな。坂道にレモンをひとつ転がしてしもうた。','島のわけぎが届いたよ。細いのほど甘いんじゃ。','店先の木箱、今度はミカンの寝床になっとるよ。'],
      reply:['レモン、どう食べよう？','わけぎで何を作ろう？','あの木箱、譲ったの？','喜んで。何時に行こう？'],
      answer:['焼き魚に絞ってごらん。皮の香りもええよ。','刻んで玉子焼きに入れてみんさい。','片付けようとしたら、しっぽで叩かれたよ。','朝のお客さんが多い時間が助かるよ。'], after:'今度の店番も、一緒に頼むな。',
      story:['木箱を運ぶと、底の板に古い屋号が残っていた。','どっちが甘いか、レモンを半分ずつかじった。どっちも酸っぱい。','誠さんが、若い頃に描いた島の絵はがきをくれた。']
    },
    {
      id:'ritsu', name:'律', age:21, group:'hillside', trait:'観察好きで、いい光を探して遠回り', hairStyle:'wavy', accessory:'camera', alt:['今日は何を撮ったの？','閉まったシャッターに窓の光が映ってた。そこだけ店が開いてるみたいでさ。'], memory:'前に話したシャッター、今度の展示で町の一枚目にしたよ。', work:'写真部の学生', top:[.72,.37,.44], hair:[.31,.19,.14], tint:'#ffc2c9',
      route:['locUniv','locQuay','locHome','locHalows',null], gift:'坂道のスケッチ',
      hello:['駅裏の路地に猫の形をした影を見つけたよ。','夕日を撮るなら線路の向こう。坂の途中で待ってる。','写真部の展示、最後の一枚がやっと決まった！'],
      reply:['いい撮影場所、教えて。','線路を入れたいな。','どんな写真？','三脚、持っていくよ。'],
      answer:['電車がカーブにさしかかる陸橋がおすすめ！','黄色い電車がちょうど夕日に染まるんだ。','渡船で居眠りするおじいちゃん。父の友だちだったよ。','頼りになる！ その代わりカメラは任せて。'], after:'次は一緒に、夜の港も撮りたいな。',
      story:['律と使い捨てカメラを交代で構えた。坂に洗濯物の影が揺れる。','軒下で出来たての写真を見せ合った。どれにも猫が写っている。','「充電切れでさ」律が手描きの坂道をプレゼントしてくれた。']
    },
    {
      id:'koharu', name:'小春', age:24, work:'路地のパン職人', group:'market', trait:'手は早いけれど、新作はじっくり考える',
      hairStyle:'bun', accessory:'bandana', tint:'#edb184', top:[.62,.39,.3], hair:[.27,.15,.12],
      route:['locHalows','locHalows','locHome',null,null],
      dayOff:[1,2], offRoute:['locHome','locQuay','locHome',null,null], indoor:'locHalows', inbox:[1,4,6],
      hello:['焼きたては坂を下りるころにちょうど食べごろ。今日は塩パンよ。','窓を開けると生地が先に寒がる。今日は発酵器を少し温めた。','朝の四時に店の灯りをつけると、配達のおじさんとだけ会うんよ。'],
      reply:['坂で食べるとしたら、どこがいい？','生地で季節が分かるんだ','朝は静かで気持ちよさそう','また塩パンの話を聞かせて'],
      answer:['自販機の横の石段。鳩がいない段に座るのがコツね。','梅雨はまったく違うよ。時計よりも手のほうが正直。','パンが焼けると、客の来ない通りまで甘いにおいになる。','明日は角に小さな印をひとつ付けてみるね。'],
      alt:['新作はどこから思いつく？','昨日買ったレモンの皮を削ったら、窓の曇りまで晴れそうな香りだった。'],
      memory:'前に話したレモンの試作、焼いたあとに皮をのせる方で決まったよ。',
      after:'風向きがいい日は、坂の上まで焼けた音が届く気がする。',
      story:['下り坂で、早起きした店の窓を一枚ずつ数えた。','紙袋の折り方だけで、雨の朝の手際が違うと教わった。','使い古した紙の値札に、店の小さな印を押してくれた。'], gift:'パン屋の値札'
    },
    {
      id:'nao', name:'奈央', age:34, work:'自転車の修理工', group:'harbor', trait:'音で不調に気づく。説明は短く的確',
      hairStyle:'cropped', accessory:'cap', tint:'#9bc2f5', top:[.2,.34,.53], hair:[.15,.14,.17],
      route:['locCareer','locQuay','locCareer','locHome',null],
      dayOff:[3], offRoute:['locHome','locQuay','locQuay',null,null], indoor:'locCareer', inbox:[0,3,5],
      hello:['坂の多い町は、下る方が自転車をよく診てやらんとね。','渡船に乗せる自転車は、空気を少なめにしてる人もおる。','今日は大きな鈴を直した。走るより、音を鳴らしたかったらしい。'],
      reply:['坂で一番減る部品って何？','島へ自転車で渡ってみたい','懐かしい音だったのかな','工具の見分け方を教えて'],
      answer:['ブレーキのゴム。後ろだけじゃなくて前も見るんよ。','片道は楽でも、帰りに向かい風が来る。水は多めにね。','持ち主が押すと、ずっと前から知ってるみたいな音がした。','同じ名前のねじでも、ぴったり入らない工具は使わない。'],
      alt:['古い車輪は直せる？','曲がり方を見ないとね。まず無理に回さず、明るい所で眺める。'],
      memory:'前の車輪の話、点検で思い出した。直す前に見ておくの、やっぱり大事。',
      after:'整備した帰りは、耳だけ少し静かになるんよ。',
      story:['坂の下で、音だけで車輪の回り方を聞き分けた。','救出した小さなねじを、古い瓶に元の持ち主の名前でしまった。','部品の紙袋に入った、使わなくなった真鍮のベルをくれた。'], gift:'小さな真鍮のベル'
    },
    {
      id:'genichi', name:'源一', age:70, work:'手描き看板の職人', group:'market', trait:'話はゆっくり。文字の余白には厳しい',
      hairStyle:'cropped', accessory:'glasses', tint:'#d9c59c', top:[.36,.35,.44], hair:[.63,.63,.65],
      route:['locHome','locHalows','locCareer',null,null],
      dayOff:[0,6], offRoute:['locHome','locQuay','locHome',null,null], indoor:'locHome', inbox:[2,5],
      hello:['通りの「酒」の字、十年かけて少しずつ色がはげた。悪くない。','看板は書いてから五歩下がる。筆を持ってる間は一画しか見えん。','古い店から、小さな看板を引き取った。店の名前は消さんでおく。'],
      reply:['消えかけた文字のどこが好き？','五歩下がって見てみる','名前が残るの、いいね','一枚描くのに何時間かかる？'],
      answer:['表は同じに見えても、雨の跡は一つずつ違うじゃろ。','夕方も忘れずに。朝は目立った字が、影でまるで変わる。','描いたのはわしでも、その名前で暮らしたのは別の人じゃ。','乾かす時間の方が長いよ。手を入れ過ぎないのも仕事。'],
      alt:['いちばん難しい文字は？','急がなきゃと思うときの「ゆ」。手の速さがそのまま残る。'],
      memory:'「ゆ」を見かけたら、前に話した筆の速さを思い出してくれ。',
      after:'新しい看板にも、雨の跡が似合う日がいずれ来る。',
      story:['消えかけた看板の文字を、紙に写して光に透かした。','夕方の逆光で色が読めるか、五歩ずつ場所を変えた。','習作の端に小さな「ゆ」を書き足し、それをくれた。'], gift:'「ゆ」の習作'
    },
    {
      id:'saki', name:'紗季', age:41, work:'地域文庫の司書', group:'hillside', trait:'静かな場所と、知らない言葉が好き',
      hairStyle:'long', accessory:'glasses', tint:'#c8afe7', top:[.48,.35,.65], hair:[.15,.17,.24],
      route:['locUniv','locUniv','locHome',null,null],
      dayOff:[1,4], offRoute:['locHalows','locHome','locQuay',null,null], indoor:'locUniv', inbox:[0,4,5],
      hello:['返却した本から、50年前の乗車券が出てきたの。捨てられないね。','坂の呼び名が地図と近所の人で違う。どちらも本当に使われてる。','雨の日の文庫は、しおりを配るといつもより早く片づくの。'],
      reply:['乗車券はどこ行き？','地図にない呼び方も知りたい','しおりには何が描いてある？','静かに過ごせる場所はある？'],
      answer:['岡山行き。でも尾道から乗ったとは限らない。二人で想像してみた。','昔の家の屋号が残った坂があるよ。由来は長い話になる。','どのドアからでも出られるように、全部違う色の小さな窓。','夕方の窓辺。鉄道が見えるのに、音が少し遅れて届く。'],
      alt:['この町が出てくる本はある？','あるよ。まず古い地図を一緒に開けば、読んだあと景色が違って見える。'],
      memory:'お話しした古い地図、次に開きやすいように海側のページに目印を挟んだよ。',
      after:'次は誰かが忘れていった乗車券で、違う旅を考えたいね。',
      story:['地図の細い線を目で追い、今はない坂の形を話した。','借り手のいない本の表紙を選ぶ手伝いをした。','古い紙に海側の窓を描いた、紫色のしおりをくれた。'], gift:'海側の窓のしおり'
    },
    {
      id:'chikage', name:'千景', age:63, work:'見守り隊の世話役', group:'hillside', trait:'声が小さくても、困りごとは見逃さない',
      hairStyle:'bob', accessory:'scarf', tint:'#f6acb7', top:[.56,.28,.39], hair:[.56,.52,.52],
      route:['locHome','locKoban','locHome',null,null],
      dayOff:[2,6], offRoute:['locHome','locHalows','locHome',null,null], indoor:'locKoban', inbox:[2,3,6],
      hello:['坂道で小さな白い足跡を見たよ。ミカンは乾いたところしか歩かないね。','水を置いておいたら、猫より先にすずめが寄ってきたの。','昨日の落とし物、名前を呼んだら持ち主が振り向いたよ。'],
      reply:['ミカン、今どのあたり？','すずめも坂を上がるのか','何を落としてた？','どこで見守っているの？'],
      answer:['階段の三段目の日陰。その前を通るなら立ち止まるだけでいいよ。','一度に上がらずに、柵づたいに少しずつ。風がある日は特にね。','片方だけの手袋。もう片方はその人の手にあった。','夕方は坂の曲がり角。お先にって言いながら歩いてるだけよ。'],
      alt:['雨の散歩で気をつけることは？','石段の端が一番滑るよ。傘を少し上げて、足元もよく見てね。'],
      memory:'前に話した石段、雨が上がっても端だけ濡れてるから気をつけて。',
      after:'名前を呼ばない挨拶でも、顔を見れば伝わるね。',
      story:['坂の踊り場で水を置く場所を日陰に移した。','ミカンと目を合わせずに、同じ景色をのんびり眺めた。','見守り隊で描いた小さな猫の反射札を、記念にくれた。'], gift:'猫の反射札'
    },
    {
      id:'yuko', name:'夕子', age:48, work:'夜間講座の先生', group:'hillside', trait:'決めつけず、質問をゆっくり待つ',
      hairStyle:'wavy', accessory:'satchel', tint:'#a8d7aa', top:[.3,.53,.39], hair:[.31,.21,.18],
      route:[null,'locUniv','locUniv','locCareer',null],
      dayOff:[5,6], offRoute:['locQuay','locHome','locHalows',null,null], indoor:'locUniv', inbox:[0,2,4],
      hello:['次の講座で「家に帰る道」を描くんだ。正解がひとつじゃないから好き。','鉛筆だけ持って来てもらうことにしたよ。定規で真っすぐにしすぎないように。','早く帰りたい人と、もう少し話したい人、どっちもいていいんだ。'],
      reply:['道はどっち向きで描く？','定規なしで描くの、いいね','描かないで見ていてもいい？','別の町の道でもいい？'],
      answer:['歩いた目の高さで。見えなかった坂は描かなくて大丈夫。','自分が迷ったところだけ、少し長く描いてもいいしね。','もちろん。前まで出なくても、席から教えてくれたら嬉しい。','遠くても近くても、その道を歩いた人の地図ならいいよ。'],
      alt:['あまり人と話せなくても平気？','挨拶だけで帰ってもいいよ。次も同じ部屋を開けておくから。'],
      memory:'前に「挨拶だけ」と言ったね。話したくなるまで、それでいいんだよ。',
      after:'帰る道はいつも違う。歩く人も少しずつ変わるからね。',
      story:['駅の階段を、目の高さから簡単な線で描いた。','講座の部屋を閉める前に、誰かが残した地図を二人で読んだ。','二人の線が違う色で残った、砂色の地図をくれた。'], gift:'線が二色の地図'
    },
    {
      id:'wataru', name:'航', age:38, work:'駅前のタクシー運転手', group:'harbor', trait:'聞き上手。急いでいる人にも道を丁寧に聞く',
      hairStyle:'cropped', accessory:'vest', tint:'#95cbd3', top:[.19,.31,.41], hair:[.15,.17,.19],
      route:['locCareer','locCareer','locQuay','locCareer',null],
      dayOff:[1,5], offRoute:[null,'locHalows','locQuay','locHome',null], indoor:'locCareer', inbox:[1,3,6],
      hello:['坂道を歩く人にしか見えない景色が、タクシーからはたくさんあるんだ。','駅前で、どの店より早く自販機の灯りがつくんよ。','同じ道でも雨の日は違う。窓の灯りが水たまりにもう一軒ずつ増える。'],
      reply:['歩いて見える一番の景色は？','早起きなのはどの辺？','雨の日に見てみたい','夜の駅前は静か？'],
      answer:['一つだけ塀が途切れる坂。進むたび海が少しずつ見える。','駅裏の人が使うやつ。開店前の通りに、そこだけ湯気が出てる。','安全なところでね。街灯の近くから見る白線がきれいだよ。','音よりも、ドアを開ける前に灯りの方が目に入るね。'],
      alt:['近道ってどうやって覚える？','先にどこへ行きたいか聞く。人ごとに楽な道が違うからね。'],
      memory:'近道の話したね。急がない人には、海の見える道を教えるようにしたよ。',
      after:'帰った人の窓に灯りがつくと、駅前に戻るまで少しうれしい。',
      story:['古い停車場の名前を、今の道と照らし合わせた。','見晴らしのいい途中の踊り場で、車の話を忘れて海を見た。','昔の駅の形を描いた地図に、遠回りの線を一本引いてくれた。'], gift:'遠回りの駅前地図'
    }
  ];
  const marketCapacity = 12;
  const sum = xs => xs.reduce((a,b)=>a+b,0);
  const money = value => '¥' + value.toLocaleString('ja-JP');
  const int = (value, cap) => Number.isSafeInteger(value) && value >= 0 ? Math.min(value,cap) : 0;
  const clock = (s) => (s.day-1)*5 + s.rpg.timeSlot + 1;
  const sky = ['晴れ','晴れ','雨','くもり','晴れ','くもり','晴れ','雨','晴れ','晴れ','くもり','晴れ','雨','くもり','晴れ'];
  function calendar(day=1) {
    const annual=window.__JUN_LIFE_CALENDAR;
    if (window.__JUN_CORE?.mode==='free' && annual) {
      const date=annual.date(day), visualWeather=annual.weather(day);
      // Existing NPC/shore clients still read only 晴れ, くもり, or 雨.
      return {season:date.season,weekday:date.weekday,weather:visualWeather.legacyLabel,
        weatherId:visualWeather.id,weatherKey:visualWeather.id,weatherLabel:visualWeather.label,
        visualWeather,date,event:annual.event(day)};
    }
    const n = Math.max(1,int(day,1e8))-1;
    return {season:['春','夏','秋','冬'][Math.floor(n/15)%4], weekday:'月火水木金土日'[n%7],
      weather:sky[(n+Math.floor(n/15)*4)%sky.length]};
  }
  const week = '月火水木金土日';
  const timeLabels = ['09:00','13:00','17:00','21:00','01:00'];
  const stories = [
    {id:'harbor-mooring', group:'harbor', title:'引き潮のロープ', trust:2, slots:[0,1], note:'船を結ぶロープを桟橋の杭に掛け直す。海の高さが目に見えて変わる。', story:'三人で手分けし、引き潮の船のロープを結び直した。手を離すと、ロープが小さく音を立てた。'},
    {id:'harbor-lights', group:'harbor', title:'向こう岸の灯り', trust:3, slots:[2,3], note:'暗くなるまで、渡船場から向こう岸の灯りが一つずつともるのを見る。', story:'桟橋から、向島の灯りが一つ、また一つと増えていくのを見届けた。途中で船が通り、海の光だけが揺れた。'},
    {id:'market-open', group:'market', title:'店が開く前', trust:2, slots:[0,1], note:'店先の空き箱を片づけ、朝一番の客を迎える準備を手伝う。', story:'紙袋と空き箱を順に並べた。パン屋の小窓が開いたとき、向かいでは一番早い客が自転車を降りた。'},
    {id:'market-sign', group:'market', title:'看板の二度目の朝', trust:3, slots:[1,2], note:'古い看板を拭き、消えかけた店の名前が通りから読めるか確かめる。', story:'古い看板をいっしょに磨いた。遠くから見ると、残すと決めた傷が文字の一部のように見えた。'},
    {id:'hill-maps', group:'hillside', title:'坂の名前をつなぐ', trust:2, slots:[1,2], note:'文庫の古地図といまの街を比べる。屋号が残った坂を歩いてみる。', story:'地図には載らない坂の名前を、その坂で暮らす人から聞いた。書きとめるまで、ゆっくり名前を繰り返してくれた。'},
    {id:'hill-photo', group:'hillside', title:'明日の写真展', trust:3, slots:[2,3], note:'小さな展示に、猫の足跡、枕木、夕方の地図の並べ方を考える。', story:'窓沿いに写真を三枚並べた。一番小さな猫の足跡の写真の前で、みんなが足を止めた。'}
  ];
  function residentLocation(p,index,day,slot) {
    const {weekday,weather} = calendar(day);
    const route = p.dayOff?.includes(week.indexOf(weekday)) ? p.offRoute : p.route;
    let loc = route[slot];
    if (index<legacyPeople) {
      if (loc==='locUniv' && (weekday==='日'||weekday==='土')) loc='locQuay';
      if (loc==='locQuay' && weather==='雨') loc=index===0?'locHome':'locHalows';
    } else if (loc==='locQuay' && weather==='雨') {
      loc=p.indoor;
    }
    return loc || null;
  }
  function neighbors(day=1,slot=0) {
    const visitors=[];
    people.forEach((p,i)=>{
      const loc=residentLocation(p,i,day,slot);
      if (loc) visitors.push({
        id:p.id,name:p.name,top:[...p.top],hair:[...p.hair],loc,age:p.age,work:p.work,
        hairStyle:p.hairStyle,accessory:p.accessory
      });
    });
    return visitors;
  }
  function relation(src,day) {
    return {
      talk:int(src?.talk,day), visit:int(src?.visit,day),
      trust:int(src?.trust,3), lastStage:int(src?.lastStage,3)
    };
  }
  function readResidentMemory(s) {
    const src=s.rpg?.portResidentMemory;
    const peopleById=Object.create(null);
    const events=Object.create(null);
    for (const [i,p] of people.entries()) {
      const raw=src?.people?.[p.id];
      const history=Array.isArray(raw?.history)?raw.history.slice(-4).map(v=>({
        day:int(v?.day,s.day), topic:int(v?.topic,1), stage:int(v?.stage,3)
      })).filter(v=>v.day):[];
      if (raw && (history.length || i>=legacyPeople)) {
        peopleById[p.id]=i<legacyPeople?{history}:{...relation(raw,s.day),history};
      }
    }
    for (const event of stories) {
      const day=int(src?.events?.[event.id],s.day);
      if (day) events[event.id]=day;
    }
    return {people:peopleById,events};
  }
  const readRelation=(d,m,p,i)=>i<legacyPeople?d.contacts[i]:m.people[p.id] || relation(null,d.mealDay);
  const memoryRow=(m,p,i)=>m.people[p.id] || (m.people[p.id]=i<legacyPeople?{history:[]}:{...relation(null,0),history:[]});
  const getsLetter=(p,i,day)=>i<legacyPeople || p.inbox.includes(week.indexOf(calendar(day).weekday));
  function storyAvailable(note,s,d,m,p,i) {
    const rel=readRelation(d,m,p,i);
    return note.group===p.group && !m.events[note.id] && rel.trust>=note.trust &&
      rel.visit!==s.day && note.slots.includes(s.rpg.timeSlot) &&
      residentLocation(p,i,s.day,s.rpg.timeSlot)!==null;
  }

  function foodStock(lots) {
    const stock=pantry.map(()=>0);
    for (const lot of lots) stock[lot.kind]+=lot.qty;
    return stock;
  }
  function legacyStock(src) {
    let left=marketCapacity;
    return originalPantry.map((_,i)=>{const n=int(src.stock?.[i],left);left-=n;return n;});
  }
  const countKind=(d,kind)=>kind<oldKinds ? d.stock[kind] : sum((d.food?.lots||[]).filter(lot=>lot.kind===kind).map(lot=>lot.qty));
  const storedTotal=d=>d.food ? sum(d.food.lots.map(lot=>lot.qty)) : sum(d.stock);
  function wasteCounts(values) {
    // Keep the established four-entry shape unless a new food really expires.
    while(values.length>oldKinds&&!values.at(-1)) values.pop();
    return values;
  }
  function newLot(kind,qty,bought,day) {
    return {kind,qty,bought,at:day,mode:'chill',remaining:freshness};
  }
  function foodSnapshot(src,day) {
    const raw=src.food, legacy=raw?.version!==1 || !Array.isArray(raw.lots);
    const expired=pantry.map(()=>0), lots=[];
    let space=marketCapacity;
    const input=legacy ? legacyStock(src).flatMap((qty,i)=>qty?[newLot(i,qty,null,day)]:[]) : raw.lots.slice(0,marketCapacity);
    for (const row of input) {
      const kind=row?.kind, qty=int(row?.qty,space);
      if (!Number.isInteger(kind) || !pantry[kind] || !qty) continue;
      space-=qty;
      const at=int(row.at,day)||day;
      const mode=typeof row.mode==='string'&&Object.hasOwn(storageLabels,row.mode)?row.mode:'chill';
      const bought=int(row.bought,at)||null;
      const lot={kind,qty,bought,at,mode,remaining:int(row.remaining,freshness)};
      if (lifeAt(lot,day)<=0) expired[kind]+=qty;
      else lots.push(lot);
    }
    const wasteDay=int(raw?.waste?.day,day);
    let waste=wasteDay ? {day:wasteDay,amounts:wasteCounts(pantry.map((_,i)=>int(raw.waste.amounts?.[i],marketCapacity)))} : null;
    if (sum(expired)) {
      const amounts=waste?.day===day ? expired.map((n,i)=>Math.min(marketCapacity,n+(waste.amounts[i]||0))) : expired.slice();
      waste={day,amounts:wasteCounts(amounts)};
    }
    return {food:{version:1,lots,waste},expired,migrate:legacy&&input.length>0};
  }
  function reconcileFood(s) {
    if (!isFreeFood()) return null;
    const {expired,migrate}=foodSnapshot(s.rpg?.portDays||{},s.day);
    if (!migrate && !sum(expired)) return null;
    s.rpg.portDays=read(s);
    const named=pantry.map(({name},i)=>expired[i]?name+' '+expired[i]+'点':'').filter(Boolean).join('、');
    return {message:named?'消費期限切れの食材を処分しました：'+named+'。':''};
  }
  // Called at the beginning of the game's next morning, before its normal
  // persistence. Neither this hook nor its migration touches coins or HP.
  const syncFood=s=>reconcileFood(s)?.message||'';
  function pickFood(d,kind) {
    return d.food.lots.filter(lot=>lot.kind===kind).sort((a,b)=>expires(a)-expires(b)||
      (a.bought||0)-(b.bought||0))[0];
  }
  function removeFood(d,kind,lot=undefined) {
    if (!countKind(d,kind)) return false;
    if (d.food) {
      lot=lot||pickFood(d,kind);
      if (!lot || lot.kind!==kind || !lot.qty || !d.food.lots.includes(lot)) return false;
      lot.qty--;
      if (!lot.qty) d.food.lots=d.food.lots.filter(other=>other!==lot);
    }
    if (kind<oldKinds) d.stock[kind]--;
    return true;
  }
  function addFood(s,d,kind) {
    if (d.food) {
      const next=newLot(kind,1,s.day,s.day);
      const lot=d.food.lots.find(x=>x.kind===kind&&x.bought===next.bought&&x.at===next.at&&x.mode===next.mode&&x.remaining===next.remaining);
      if (lot) lot.qty++;
      else d.food.lots.push(next);
    }
    if (kind<oldKinds) d.stock[kind]++;
  }

  // Build a bounded copy every time the player enters or acts. No save
  // strings become markup; the Story shape and buying flow stay unchanged.
  function read(s) {
    const src = s.rpg?.portDays || {};
    const food=isFreeFood()?foodSnapshot(src,s.day).food:null;
    const stock = food?foodStock(food.lots).slice(0,oldKinds):legacyStock(src);
    const owned = goods.map((_,i)=>src.owned?.[i]===true);
    const spots = zones.map((_,i)=>{
      const id=src.spots?.[i];
      return Number.isInteger(id) && owned[id] && Array.isArray(src.spots) &&
        src.spots.indexOf(id)===i ? id : -1;
    });
    const contacts = people.slice(0,legacyPeople).map((_,i)=>relation(src.contacts?.[i],s.day));
    const cooked=int(src.cooked,s.day);
    // `cooked` stays a day number. Missing/invalid bits on a legacy save
    // cooked today remain conservative for that day, not the following day.
    const hasCookWindows=food&&src.cooked===s.day&&[MORNING_COOK,EVENING_COOK,ALL_COOK].includes(src.cookWindows);
    return { stock,owned,spots,contacts, clean:int(src.clean,s.day), cooked,
      lastMeal:int(src.lastMeal,clock(s)), meals:src.mealDay===s.day?int(src.meals,99):0,
      mealDay:s.day, spent:int(src.spent,1e9), ...(food?{food}:{}),
      ...(hasCookWindows?{cookWindows:src.cookWindows}:{}) };
  }
  function feed(s,d=read(s)) {
    d.lastMeal=clock(s);
    d.meals++;
    s.rpg.portDays=d;
  }
  function describe(s,d) {
    const slot=s.rpg.timeSlot;
    const gap=d.lastMeal?clock(s)-d.lastMeal:slot+1;
    const m=readResidentMemory(s);
    const rels=people.map((p,i)=>readRelation(d,m,p,i));
    return {stock:storedTotal(d), meals:d.meals,
      unread:rels.filter((c,i)=>c.talk!==s.day && getsLetter(people[i],i,s.day)).length,
      friends:rels.filter(c=>c.trust>=2).length,
      hunger:gap===0?'満腹':gap<3?'腹八分':'空腹',
      cleanliness:d.clean===s.day?'掃除済み':s.day-(d.clean||1)<2?'整っている':'ほこり気味',
      fatigue:s.rpg.hp<30?'へとへと':s.rpg.hp<65?'ひと休み':'元気'};
  }
  const letterView=s=>({day:s.day,slot:s.rpg.timeSlot,calendar,state:letters.read(s.rpg.portLetters,s.day)});
  function summary() {
    const s=window.__JUN_CORE.getSave();
    const result=describe(s,read(s));
    return letters?{...result,letterUnread:letters.unseen(letterView(s))}:result;
  }

  const iconPaths = {
    kitchen:'M3 11h18v2a9 8 0 0 1-18 0z M7 10V8a5 5 0 0 1 10 0v2 M6 21h12',
    room:'M3 19v-7q0-3 3-2l1 4h10l1-4q3-1 3 2v7z M5 10V7q0-3 3-3h8q3 0 3 3v3 M6 19v2m12-2v2',
    contacts:'M3 6q0-2 2-2h14q2 0 2 2v10q0 2-2 2h-9l-5 4v-4q-2 0-2-2z M8 9h8 M8 13h5',
    store:'M3 9h18l-2 11H5z M8 9V7a4 4 0 0 1 8 0v2 M9 13v2m6-2v2'
  };
  function icon(id) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="${iconPaths[id]}"/></svg>`;
  }
  function nav(current) {
    return `<nav aria-label="暮らしの行き先" class="port-nav">${['kitchen','store','room','contacts'].map((id,i)=>
      `<button id="port-${id}" type="button" ${current===id?'aria-current="page"':''}>${icon(id)}${['台所','買い物','模様替え','ご近所'][i]}</button>`
    ).join('')}</nav>`;
  }
  function wire(el) {
    for (const id of Object.keys(rooms)) {
      const btn=el.querySelector('#port-'+id);
      btn.onclick=()=>open(id);
    }
  }
  function home(body) {
    const s=window.__JUN_CORE.getSave(), c=calendar(s.day), v=summary();
    const section=document.createElement('section');
    section.className='port-home';
    section.innerHTML=`<div><b>${c.date ? c.date.label+'　' : ''}${c.season}・${c.weekday}曜　${c.weatherLabel || c.weather}</b><span>${c.date?'食材':'冷蔵庫'} ${v.stock}　／　便り ${v.unread}件</span></div>${nav()}`;
    wire(section);
    if (window.__JUN_CORE.mode==='free' && window.__JUN_HOUSING?.open) {
      const move=document.createElement('button');
      move.id='homeHousingBtn';move.type='button';move.className='mg-btn cyan';
      move.textContent='住まいの窓口 ｜ 内見・引っ越し';
      move.onclick=()=>window.__JUN_HOUSING.open();
      section.append(move);
    }
    body.querySelector('.om-flat').after(section);
    if (c.event?.locId==='locHome') installSeasonalWindow(section,c);
  }

  function installSeasonalWindow(host,current) {
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    const place=document.createElement('section');
    place.className='om-panel om-season-window';
    place.dataset.seasonalEvent=current.event.id;
    const h=document.createElement('h3');
    h.textContent='窓辺の季節 ｜ '+current.event.title;
    const d=document.createElement('p');
    d.textContent=current.event.description;
    const view=document.createElement('button');
    view.type='button';
    view.id='port-season-window';
    view.className='mg-btn cyan';
    const result=document.createElement('p');
    result.setAttribute('role','status');
    const s=core.getSave();
    const available=current.event.slots.includes(s.rpg.timeSlot);
    const heading='季節の一景「'+current.event.title+'」';
    const observedDay=s.day;
    const marker='DAY'+observedDay+' ';
    const recorded=()=>core.getSave().rpg.diary?.some(line=>line.startsWith(marker) && line.includes(heading));
    const time=current.event.slots.map(slot=>timeLabels[slot]).join('・');
    const sync=()=>{
      view.disabled=!available || recorded();
      view.textContent=recorded()?'今日の景色は日記に記録済み':'窓から眺める ／ 時間消費なし';
      if (!available) result.textContent='見ごろ：'+time;
    };
    view.addEventListener('click',()=>{
      const live=core.getSave(), card=calendar(live.day);
      if (live.day!==observedDay || card.event?.id!==current.event.id || !card.event.slots.includes(live.rpg.timeSlot) || recorded()) return;
      const sheltered=card.visualWeather.wet>.2 || card.visualWeather.fog>.5;
      const text=card.event[sheltered?'shelter':'scene'];
      hub.addDiary(heading+'。'+text);
      core.persist(false);
      result.textContent=text+'　日記に残した。';
      sync();
    });
    sync();
    place.append(h,d,view,result);
    host.after(place);
  }


  // The room is illustrated here rather than downloaded; its light changes
  // with the existing clock. Furniture silhouettes share a floor anchor.
  const sketches=[
    `<path d="M-11-21h22L8 0H-8z" fill="#c75e39"/><path d="M-13-22h26v5h-26" fill="#ee9f63"/>
      <path d="M0-21l1-35m-1 26-10-11m11 2 9-11" fill="none" stroke="#5a4930" stroke-width="2"/>
      <path d="M0-37Q-18-37-17-52Q-1-52 0-37M0-28Q13-27 17-42Q1-43 0-28M0-45Q-5-59 6-65Q13-49 0-45" fill="#39694f"/>
      <path d="M3-43Q9-63 21-57Q19-44 3-43M-2-30Q-17-29-17-39Q-10-41-2-30" fill="#75a958"/>
      <g fill="#f7de55"><circle cx="-8" cy="-45" r="4"/><circle cx="9" cy="-34" r="4"/></g>`,
    `<ellipse cy="-2" rx="15" ry="4" fill="#745449"/><path d="M0-3v-51" stroke="#725442" stroke-width="4"/>
      <path d="M-11-65h22l8 23h-38z" fill="#ffdea1"/><ellipse cy="-42" rx="19" ry="4" fill="#f8b75d"/>
      <path d="M10-42v12" stroke="#6e4928"/><circle cx="10" cy="-29" r="2" fill="#bd7a45"/>`,
    `<rect x="-26" y="-50" width="52" height="51" rx="1" fill="#81543a"/><rect x="-22" y="-46" width="44" height="43" fill="#513327"/>
      <path d="M-19-25v-17m9 17v-15M6-4v-13m9 13v-16" stroke="#b76543" stroke-width="6"/>
      <path d="M-2-25v-13m9 13 6-18M-12-4l-7-16" stroke="#79a6a4" stroke-width="7"/>
      <path d="M-26-23h52M-26-49h52" stroke="#d5a069" stroke-width="4"/>`,
    `<path d="M-22 0v-25m44 0V0" stroke="#684126" stroke-width="5"/>
      <rect x="-23" y="-47" width="46" height="39" rx="9" fill="#205459"/>
      <rect x="-19" y="-45" width="38" height="23" rx="6" fill="#528681"/>
      <rect x="-22" y="-20" width="44" height="10" rx="4" fill="#72a8a1"/>
      <path d="M-25-30v21h50v-21" stroke="#a86c3b" stroke-width="6" fill="none"/>`
  ];
  function studio(s,d) {
    const night=s.rpg.timeSlot>=3, dusk=s.rpg.timeSlot===2;
    const wet=calendar(s.day).weather==='雨';
    const light=night?'#26384d':wet?'#95b1bf':dusk?'#f3b682':'#a2dde9';
    const wall=night?'#665040':wet?'#b0b0a7':dusk?'#d7976e':'#d9c5a5';
    return `<svg class="port-scene" role="img" aria-label="部屋の様子。${zones.map((z,i)=>z+'：'+(goods[d.spots[i]]?.name||'空き')).join('、')}" viewBox="0 0 336 162" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="port-weave" patternUnits="userSpaceOnUse" width="4" height="3"><path d="M0 0h4M1 0v3" stroke="#5d3218" stroke-opacity=".11" stroke-width=".55"/></pattern>
        <linearGradient id="port-shade" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#2d1912" stop-opacity=".4"/><stop offset=".21" stop-color="#391916" stop-opacity="0"/><stop offset=".77" stop-color="#391916" stop-opacity="0"/><stop offset="1" stop-color="#2d1912" stop-opacity=".52"/></linearGradient>
        <linearGradient id="port-sky" x2="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${night?'#685771':'#fff4cc'}"/></linearGradient>
        <radialGradient id="port-glow"><stop stop-color="#fff5b4" stop-opacity=".8"/><stop offset="1" stop-color="#ffb241" stop-opacity="0"/></radialGradient>
      </defs>
      <path fill="${wall}" d="M0 0h336v162H0z"/>
      <path fill="#261909" opacity=".23" d="M0 0h36v109L0 160zM336 0h-36v109l36 51z"/>
      <path fill="${night?'#51413b':'#a87553'}" d="M0 159l36-53h264l36 53v3H0z"/>
      <path fill="${night?'#85735d':'#dfc38c'}" d="M36 113h264l23 46H13z"/>
      <path fill="url(#port-weave)" d="M36 113h264l23 46H13z"/>
      <path fill="none" stroke="#534b38" opacity=".7" stroke-width="2" d="M104 113l-10 46m138 0-10-46M24 135h288M160 113l-1 22"/>
      <path fill="url(#port-shade)" d="M0 0h336v162H0z"/>
      <path fill="url(#port-sky)" stroke="#63462c" stroke-width="6" d="M76 12h184v92H76z"/>
      <path fill="${night?'#1b2835':'#5c8577'}" d="M77 51q16-14 33-7t28 2q29-12 58 0t65-3v28H77z"/>
      <path d="M94 63v-7h13v7m15 0v-5h9v5m28 0v-8h10v8m4 0v-4h13v4m17 0v-6h15v6m3 0v-9h9v9" fill="${night?'#534755':'#adb599'}"/>
      <path d="M97 59h5m21 2h4m34-3h5m9 3h8m22-2h9m9-2h5" stroke="${night?'#fed78c':'#6f7675'}" stroke-width="2"/>
      <path fill="${night?'#143046':'#5497a0'}" d="M77 63h184v38H77z"/>
      <path d="M80 70h13m52 3h23m21 11h40m-132 9h44m32-17h28m0-10h38" stroke="#fff" stroke-opacity=".38"/>
      <path d="M182 70h23l-4 4h-17zM190 66h9v4h-9z" fill="#f9f1d8"/>
      <path d="M76 84h183M93 84v18m25-18v18m25-18v18m25-18v18m25-18v18m25-18v18m25-18v18" stroke="#4d4b46" stroke-width="1.5"/>
      <path d="M168 12v92M36 105h264M31 4h274" stroke="#69503d" stroke-width="5"/>
      <path d="M68 7h42l-17 58 11 45H66zm199 0h-40l17 58-11 45h35z" fill="${night?'#324944':'#729981'}"/>
      <path d="M71 10l3 93M85 10l-3 81m179-81-5 93m-10-93 4 84" stroke="#fff" stroke-width="5" opacity=".16"/>
      ${wet?'<path stroke="#fff9" stroke-width="1.5" d="M123 14l-5 13m25 4-5 13m84-20-5 13m-7 9-5 13m-14-30-4 11m-30 25-4 11"/>':''}
      ${!wet&&!night?'<path fill="#fff6bd" opacity=".28" d="M110 106h120l-69 56H37z"/>':''}
      ${d.contacts.map((c,i)=>c.trust>=3?`<g data-keepsake="${i}" transform="translate(276 ${17+i*23})"><rect width="18" height="15" fill="#f8eac8"/><rect x="2" y="2" width="14" height="10" fill="${people[i].tint}"/><path d="M2 12l6-6 4 4 4-4v6" fill="#436568"/></g>`:'').join('')}
      ${d.spots.map((id,i)=>id<0?'':`<g transform="translate(${[59,165,273][i]} ${[137,126,139][i]})"><ellipse cy="0" rx="32" ry="6" fill="#392713" opacity=".3"/>${id===1&&(night||dusk)?'<circle cy="-50" r="71" fill="url(#port-glow)"/>':''}${sketches[id]}</g>`).join('')}
      ${d.clean===s.day?'<path fill="#fffbdd" d="M126 120l1 6 5 1-5 1-1 6-1-6-6-1 6-1zM203 132l2 7 6 2-6 2-2 7-2-7-6-2 6-2z"/>':''}
    </svg>`;
  }

  const groceryArt = [
    '<path d="M6 21Q5 10 14 12Q20 5 27 11Q36 10 36 23" fill="#fff9e4"/><path d="M3 21Q5 38 21 37Q36 38 39 21" fill="#639294"/><path d="M5 24h32M15 37h12" stroke="#e8e6c8" stroke-width="2"/>',
    '<ellipse cx="14" cy="22" rx="10" ry="14" fill="#d88b54" transform="rotate(18 14 22)"/><ellipse cx="27" cy="23" rx="10" ry="14" fill="#f6c689" transform="rotate(-13 27 23)"/><ellipse cx="23" cy="17" rx="2" ry="4" fill="#ffefc6"/>',
    '<path d="M7 34C2 31 4 23 11 15Q24 5 34 8C41 20 31 31 22 33Q14 36 7 34" fill="#edc94e"/><path d="M25 11Q11 15 10 2Q22 1 25 11" fill="#6bb17f"/><path d="M12 23q4-7 12-8" fill="none" stroke="#ffec93" stroke-width="3"/>',
    '<path d="M10 35Q11 16 18 4M14 36Q20 14 26 6M18 38Q24 20 35 10" stroke="#70be83" stroke-width="5" fill="none"/><path d="M7 27l17 5" stroke="#e4ab64" stroke-width="4"/><path d="M10 34l-1 4m9-2-1 4" stroke="#e8e6c8" stroke-width="4"/>'
  ];
  const fishCount = s => Array.isArray(s.rpg.onomichi?.basket)?s.rpg.onomichi.basket.length:0;
  function cookingWindow(s,d) {
    if (!isFreeFood()) return {blocked:d.cooked===s.day};
    const morning=s.rpg.timeSlot<2, bit=morning?MORNING_COOK:EVENING_COOK;
    const used=d.cooked===s.day ? (d.cookWindows??ALL_COOK) : 0;
    const blocked=(used&bit)!==0;
    const status=used===ALL_COOK?'本日の自炊は終了':morning?'朝・昼は調理済み':'夕方以降は調理済み';
    const hint=used===ALL_COOK ? '本日の自炊は終了しました。次は翌朝です。'
      :blocked ? (morning?'朝・昼の自炊は済みました。次は夕方17:00からです。':'夕方以降の自炊は済みました。次は翌朝です。')
      :('いまは'+(morning?'朝・昼':'夕方以降')+'の自炊枠です。朝・昼（09:00・13:00）と夕方以降（17:00〜）に各1回、自炊できます。');
    return {used,bit,blocked,status,hint};
  }
  const canCook = (s,d,m) => !cookingWindow(s,d).blocked && m.needs.every(i=>d.stock[i]>0) && (!m.fish||fishCount(s)>0);
  function cookMeal(s,d,ingredients,fishIndex,hpGain,hub) {
    const period=cookingWindow(s,d);
    if (period.blocked) return null;
    const counts=new Map();
    for (const [kind,qty] of ingredients) counts.set(kind,(counts.get(kind)||0)+qty);
    for (const [kind,qty] of counts) if (countKind(d,kind)<qty) return null;
    const basket=s.rpg.onomichi?.basket;
    if (fishIndex>=0&&(!Array.isArray(basket)||fishIndex>=basket.length)) return null;
    // The pantry is a bounded copy until feed publishes it. The two recipe
    // entry points consume the same window before either can grant recovery.
    for (const [kind,qty] of counts) {
      for (let n=0;n<qty;n++) if (!removeFood(d,kind)) return null;
    }
    if (fishIndex>=0) basket.splice(fishIndex,1);
    d.cooked=s.day;
    if (period.bit) d.cookWindows=period.used|period.bit;
    feed(s,d);
    const before=s.rpg.hp;
    s.rpg.hp=hub.clampHp(before+hpGain);
    return s.rpg.hp-before;
  }
  const available = (s,d,id) => {
    const offer=offers.get(id);
    return !!offer && (offer.kind!==undefined?storedTotal(d)<marketCapacity:!d.owned[offer.slot]);
  };
  function kitchenView(s,d) {
    const period=cookingWindow(s,d);
    return {
      state:kitchen.read(s.rpg.portKitchen,s.day), stock:Object.fromEntries(pantry.map((item,i)=>[item.id,countKind(d,i)])),
      basket:s.rpg.onomichi?.basket||[], cooked:period.blocked,
      cookHint:period.hint, cookStatus:period.status
    };
  }
  function foodDate(day) {
    const date=window.__JUN_LIFE_CALENDAR?.date(day);
    return Number.isInteger(date?.month)&&Number.isInteger(date?.date) ?
      `DAY ${day}（${date.month}/${date.date}）` : `DAY ${day}`;
  }
  function pantryRows(s,d) {
    const {lots,waste}=d.food;
    const discarded=pantry.map(({name},i)=>waste?.amounts[i]?name+' '+waste.amounts[i]+'点':'').filter(Boolean).join('、');
    const order=lots.map((lot,index)=>({lot,index})).sort((a,b)=>expires(a.lot)-expires(b.lot)||a.index-b.index);
    return `<p>冷蔵・冷凍・常温で合計${marketCapacity}点。期限日の夜まで使えます。料理は同じ食材の期限が近いものから。魚かごは別です。</p>
      ${discarded?`<p id="port-waste-line">${foodDate(waste.day)}に期限切れで処分：${discarded}。</p>`:''}
      ${order.length?order.map(({lot,index})=>`<div class="port-row" data-port-food-lot="${index}">
        <div><b>${pantry[lot.kind].name}　残り${lot.qty}点</b>
          <small>${storageLabels[lot.mode]} ／ ${lot.bought?'購入 '+foodDate(lot.bought):'購入日不明（以前の在庫）'}<br>
          消費期限 ${foodDate(expires(lot))}${expires(lot)===s.day?'（今日まで）':''}</small></div>
        <button id="port-lot-${index}" aria-label="${pantry[lot.kind].name}の保管先・廃棄を確認">管理</button>
      </div>`).join(''):`<p>食材はありません。「買い物」から補充できます。</p>`}
      <p>期限はゲーム内の目安です。</p>`;
  }
  function foodManage(s,lot) {
    return `<section class="port-board port-confirm" aria-labelledby="port-quote">
      <h3 id="port-quote" tabindex="-1">${pantry[lot.kind].name}の保管</h3>
      <p>残り${lot.qty}点 ／ ${storageLabels[lot.mode]} ／ 消費期限 ${foodDate(expires(lot))}まで</p>
      <p>保管先の変更は無料。移動するまでに減った鮮度は戻りません。</p>
      ${Object.entries(storageLabels).map(([mode,label])=>`<button id="port-keep-${mode}" ${lot.mode===mode?'disabled':''}>
        ${label}${lot.mode===mode?'（現在）':`に移す ／ ${foodDate(expires(lot,mode,s.day))}まで`}</button>`).join('')}
      <button id="port-lot-drop">1点廃棄する（確認へ）</button>
      <button id="port-cancel">戻る</button></section>`;
  }
  function storeFoods(s,d) {
    const row=(p,i)=>`<div class="port-row">
      ${groceryArt[i]?`<svg class="port-produce" aria-hidden="true" viewBox="0 0 42 42">${groceryArt[i]}</svg>`:
        `<svg class="port-produce port-ingredient" aria-hidden="true" viewBox="0 0 42 42"><path d="M13 5h16l4 31H9z" fill="${p.color}" stroke="#1d2d2f"/><path d="M12 10h18M11 27h20" stroke="#f5ebd1" opacity=".65"/><path d="M14 16h14v8H14z" fill="#ebe2cc" opacity=".8"/></svg>`}
      <div><b>${p.name}　${money(p.price)}</b><small>${p.unit}　／　${d.food?'保管中':'冷蔵庫に'}${countKind(d,i)}点${d.food?`<br>冷蔵の消費期限 ${foodDate(expires(newLot(i,1,s.day,s.day)))}まで`:''}</small></div>
      ${buyButton(s,d,foodKey(i),p)}
    </div>`;
    const basics=originalPantry.map(row).join('');
    if (!kitchen) return basics;
    return basics+[
      ['grain','麺・米・パン'],['produce','野菜と香味'],['other','肉・豆腐・だし']
    ].map(([group,label])=>`<details class="port-cook-store-group"><summary>${label}</summary>
      ${pantry.map((p,i)=>p.group===group?row(p,i):'').join('')}</details>`).join('');
  }
  function panel(s,d,id,focus,cookGroup) {
    const v=describe(s,d);
    switch (id) {
      case 'kitchen': return `
        <section class="port-board"><div class="port-title"><b>${d.food?'食材の保管':'冷蔵庫'}　${v.stock}/${marketCapacity}</b><span>魚かご ${fishCount(s)}/6</span></div>
          <div class="port-shelf">${originalPantry.map((p,i)=>`<span style="--food:${p.color}">${['ご飯','たまご','レモン','わけぎ'][i]} <b>${d.stock[i]}</b></span>`).join('')}</div>
          ${d.food?pantryRows(s,d):v.stock===marketCapacity?`<p>冷蔵庫が満杯です。料理するか、食材を1点手放すと空きができます。</p>
            ${pantry.map((item,i)=>d.stock[i]?`<button id="port-drop-${i}">${item.name}を1点手放す（確認へ）</button>`:'').join('')}`
            :`<p>${v.stock?'足りないものは「買い物」へ。':'まずは「買い物」でご飯とたまごを選ぼう。'}魚は海岸通りで釣れます。</p>`}</section>
        <section class="port-board"><div class="port-title"><b>今日の一皿</b><span>HP ${int(s.rpg.hp,100)}　・　${v.hunger}</span></div>
          <p>${isFreeFood()?cookingWindow(s,d).hint+' 調理で時間は進みません。魚はかごの先頭から使います。'
            :d.cooked===s.day?'今日はもう自炊しました。次は明日の朝。':'自炊は1日1回。時間はそのまま。魚はかごの先頭から使います。'}</p>
          ${recipes.map((m,i)=>`<div class="port-row">
            <div><b>${m.name}</b><small>${m.needs.map(n=>pantry[n].name).concat(m.fish?['魚1匹']:[]).join(' ＋ ')}</small></div>
            <button id="port-cook-${i}" ${canCook(s,d,m)?'':'disabled'} aria-label="${m.name}を作って食べる、HPプラス${m.hp}">作る ＋${m.hp}</button>
          </div>`).join('')}</section>
        ${kitchen?kitchen.board(kitchenView(s,d),cookGroup):''}
        <button id="port-fish">海岸通りに出かける　→</button>`;
      case 'store': return `
        <section class="port-board"><div class="port-title"><b>食品売場</b><span>${d.food?'食材':'冷蔵庫'} ${v.stock}/${marketCapacity}</span></div>
          <p>お買い物は時間経過なし。翌朝の食費・雑費とは別のお支払いです。</p>
          ${kitchen?`<div class="port-cook-actions"><button id="port-recipe-memo">買い物メモ</button><button id="port-recipe-tools">調理器具売場</button></div>`:''}
          ${storeFoods(s,d)}</section>
        <button id="port-work">ハローズのシフト選択へ　→</button>`;
      case 'room':return `
        <section class="port-board port-flat">${studio(s,d)}
          <div class="port-title"><b>六畳一間</b><span>${v.cleanliness}　／　${v.fatigue}</span></div>
          <div class="port-zones">${zones.map((z,i)=>`<span>${z}<b>${goods[d.spots[i]]?.name||'空き'}</b></span>`).join('')}</div>
          <button id="port-clean" ${d.clean===s.day?'disabled':''}>${d.clean===s.day?'今日は掃除済み': '窓を拭いて畳を掃く　・　無料'}</button>
        </section>
        <section class="port-board"><div class="port-title"><b>商店街の古道具便</b><span>送料込み</span></div>
          <p>設置・移動・収納は無料。場所を入れ替えて自分らしい部屋に。</p>
          ${goods.map((g,i)=>`<div class="port-row">
            <div><b>${g.name}</b><small>${d.owned[i]?(zones[d.spots.indexOf(i)]||'収納中'):money(g.price)+'　'+g.hint}</small></div>
            ${d.owned[i]?`<button id="port-move-${i}">配置する</button>`:buyButton(s,d,i+oldKinds,g)}
          </div>`).join('')}</section>`;
      case 'contacts': return contacts(s,d,focus);
    }
  }
  function buyButton(s,d,i,p) {
    const full=!available(s,d,i), tooMuch=s.walletYen<p.price;
    return `<button id="port-buy-${i}" aria-label="${p.name}の購入を確認する" ${full||tooMuch?'disabled':''}>${full?'満杯':tooMuch?'残高不足':'購入へ'}</button>`;
  }

  const textile=rgb=>'rgb('+rgb.map(v=>Math.round(v*255)).join(' ')+')';
  const trims=['#d9bbc4','#c8ab8f','#9e7771','#f0bf9e','#cf9e78','#d5b998','#b57f64','#e1ad99','#d2a086','#bf9b84'];
  const hairShapes={
    bob:'M16 21Q18 5 36 6Q55 5 56 26L55 49l-10-5 3-15Q32 27 27 18l-4 17 2 13-10-3z',
    cropped:'M17 26Q17 10 26 8Q43 0 52 15L56 28l-7 3-3-12-8 5-5-7-9 13z',
    wavy:'M15 21Q13 14 22 12Q23 6 32 8Q44 2 51 10Q58 13 56 27l-6 6-3-12-8 2-7-8-6 9-4-1-2 10z',
    bun:'M17 24Q16 15 22 11Q25 4 32 8Q34 2 43 6Q54 3 55 16l1 12-7 4-4-12-9 3-7-4-6 15z',
    long:'M14 30Q13 13 25 7Q44 0 54 13l5 39-9 6-7-12 7-20-8-6-9-6-12 13 3 23-9 3z'
  };
  const accents={
    satchel:'<path d="M24 48l25 21" stroke="#e1b879" stroke-width="3"/>',
    apron:'<path d="M21 52l8-3v9h14v-9l8 3v20H21z" fill="#365148"/><path d="M28 64h16" stroke="#ecba81"/>',
    camera:'<path d="M22 47l13 16 16-16" fill="none" stroke="#253640" stroke-width="3"/><rect x="28" y="60" width="17" height="9" rx="2" fill="#223742"/><circle cx="36" cy="64" r="3" fill="#86bdc6"/>',
    cap:'<path d="M14 23Q16 8 37 8Q54 9 58 23l-15 2-27 1z" fill="#25627d"/><path d="M43 24q12-3 19 1-6 4-16 3z" fill="#152c45"/>',
    glasses:'<path d="M24 31q0 5 5 5t5-5zm15 0q0 5 5 5t5-5zm-5 1h5" fill="none" stroke="#263233" stroke-width="1.4"/>',
    scarf:'<path d="M24 48q12 2 24 0l-5 8-5-2-3 10-7-4 3-5z" fill="#ffdda7"/>',
    vest:'<path d="M21 50l4-2 10 10 11-10 5 2-5 22H26z" fill="#23343d"/><path d="M35 54l-2 9 2 5 3-5-2-9z" fill="#aa6754"/><path d="M41 59h5" stroke="#efcf90"/>',
    bandana:'<path d="M17 19l9-8 13-3 15 6 2 9-15-4z" fill="#a73f57"/><path d="M21 18l1-2m10 2 1-2m10 1 1-2m8 4 1-2" stroke="#fbd4a2"/>'
  };
  function portrait(p,i,mini=false) {
    return `<svg class="port-npc-portrait${mini?' mini':''}" viewBox="0 0 72 72" aria-hidden="true">
      <rect width="72" height="72" rx="10" fill="#132b32"/><circle cx="36" cy="32" r="26" fill="${p.tint}" opacity=".23"/>
      <path d="M8 72v-6q1-11 17-16l5-5h13l5 5q15 4 16 16v6z" fill="${textile(p.top)}"/>
      <path d="M30 40h12v10l-6 6-6-6z" fill="${trims[i]}"/>
      <path d="M19 25Q20 12 36 12Q51 12 54 26l-5 13-7 7-12-1-9-9z" fill="${trims[i]}"/>
      <path d="M25 39l7 5 10 1 7-6M33 39q3 2 6 0" fill="none" stroke="#3a302c" stroke-opacity=".51" stroke-width=".9"/>
      <path d="${hairShapes[p.hairStyle]}" fill="${textile(p.hair)}"/>
      <path d="M24 30l6-1m12 0 5 1" stroke="#312728" stroke-width="1.2"/>
      <circle cx="28" cy="32" r="1.2" fill="#242024"/><circle cx="44" cy="32" r="1.2" fill="#242024"/>
      ${p.age>=58?'<path d="M25 34l-2 2m23-2 2 2M31 38l1 1m9-1-1 1" stroke="#683f3c" stroke-opacity=".7" stroke-width=".9"/>':''}
      ${accents[p.accessory]||''}</svg>`;
  }
  function dialogue(p,stage,topic) {
    return topic===1?p.alt:[p.reply[stage],p.answer[stage]];
  }
  function contacts(s,d,focus) {
    const m=readResidentMemory(s), p=people[focus], c=readRelation(d,m,p,focus);
    const here=residentLocation(p,focus,s.day,s.rpg.timeSlot);
    const where=here ? placeName[here] : '今は街にいません';
    const history=m.people[p.id]?.history||[];
    const current=history.find(v=>v.day===s.day);
    const previous=history.filter(v=>v.day<s.day);
    const stage=current?.stage ?? (c.visit===s.day?c.lastStage:c.trust);
    const [reply,answer]=dialogue(p,stage,current?.topic||0);
    const remember = previous.at(-1)?.topic===1?p.memory:'';
    const met=c.visit===s.day, sent=c.talk===s.day;
    const events=stories.filter(note=>note.group===p.group);
    const available=events.filter(note=>storyAvailable(note,s,d,m,p,focus));
    const done=stories.filter(note=>m.events[note.id]);
    const openNote=sent || getsLetter(p,focus,s.day);
    return `${letters?letters.preview(letterView(s)):''}<section class="port-board port-npc-directory" aria-label="住民名簿">
      <div class="port-title"><b>坂と港の顔なじみ</b><span>住民 ${people.length}人</span></div>
      <p>ここなら、いつでも便りを送れます。その日の会話や一緒に過ごしたことは記録に残ります。</p>
      <div class="port-npc-grid">${people.map((person,i)=>{
        const loc=residentLocation(person,i,s.day,s.rpg.timeSlot);
        const letter=getsLetter(person,i,s.day) && readRelation(d,m,person,i).talk!==s.day;
        return `<button id="port-person-${i}" aria-pressed="${focus===i}" aria-controls="port-npc-detail" aria-label="${person.name}、${person.work}、${letter?'新しい便りあり、':''}${loc?placeName[loc]:'外出なし'}">
          ${portrait(person,i,true)}<span><strong>${person.name}${letter?'<i class="port-npc-unread" aria-hidden="true"></i>':''}</strong>
          <small>${loc?placeName[loc]:'外出なし'}</small></span></button>`;
      }).join('')}</div></section>
      <section id="port-npc-detail" class="port-board port-npc-contact" style="--friend:${p.tint}" aria-labelledby="port-npc-name">
        <div class="port-npc-profile">${portrait(p,focus)}<div>
          <small>${neighborhoods[p.group]}　／　${p.age}歳</small>
          <h3 id="port-npc-name" tabindex="-1" aria-describedby="port-npc-detail-position">${p.name} <span>${p.work}</span></h3>
          <p>${p.trait}</p></div></div>
        <div class="port-title"><span id="port-npc-detail-position">${where}</span><span>${c.trust>=2?'友だち':c.trust===1?'顔なじみ':'知り合い'}　${c.trust}/3</span></div>
        ${c.trust>=3?`<p>${focus<legacyPeople?'壁の思い出':'記録に残った思い出'}「${p.gift}」</p>`:''}
        <details class="port-npc-fold"><summary>今日の予定</summary><p>${p.dayOff?`曜日で行き先が変わります。休み：${p.dayOff.map(i=>week[i]).join('・')}曜。`:'朝・昼・夕方で行き先が変わります。'}</p>
          <ul class="port-npc-schedule">${timeLabels.map((time,slot)=>{
            const loc=residentLocation(p,focus,s.day,slot);
            return `<li${slot===s.rpg.timeSlot?' aria-current="time"':''}><time>${time}</time><span>${loc?placeName[loc]:'外出なし'}</span></li>`;
          }).join('')}</ul></details>
        ${openNote?`<div class="port-chat">${stage>=3?p.after:p.hello[stage]}</div>`:'<p>今日は新しい便りがありません。こちらから声をかけてみましょう。</p>'}
        ${remember?`<p class="port-npc-memory">前の便りを覚えている：${remember}</p>`:''}
        ${sent?`<div class="port-chat me">${reply}</div><div class="port-chat">${answer}</div>`:
          `<button id="port-reply-${focus}">${reply}</button><button id="port-ask-${focus}">${p.alt[0]}</button>`}
        ${met?'<p>今日は一緒に過ごしました。また別の日に。</p>':
          sent&&here&&s.rpg.timeSlot<4?`<button id="port-walk-${focus}">${where}で散歩する（約4時間）</button>`:''}
        ${previous.length?`<details class="port-npc-fold"><summary>過去の便り（${previous.length}件）</summary><ol>
          ${previous.slice().reverse().map(entry=>`<li><b>DAY ${entry.day}</b><div>${dialogue(p,entry.stage,entry.topic)[0]}<br>${dialogue(p,entry.stage,entry.topic)[1]}</div></li>`).join('')}</ol></details>`:''}
        <button id="port-npc-roster">名簿に戻る</button>
      </section>
      <section class="port-board port-npc-events" aria-label="近所の出来事">
        <div class="port-title"><b>近所の出来事</b><span>記録 ${done.length}/${stories.length}</span></div>
        ${events.map(note=>`<div><strong>${note.title}</strong>
          ${m.events[note.id]?`<p>DAY ${m.events[note.id]}に体験しました。</p>`
          :available.includes(note)?`<p>${note.note}</p><button id="port-event-${note.id}">一緒に過ごす（確認へ）</button>`
          :`<p>${c.trust<note.trust?'親しさ '+note.trust+'/3 で誘われます。':met?'今日はまた今度。':note.slots.map(slot=>timeLabels[slot]).join('・')+'、会えるときに。'}</p>`}</div>`).join('')}
        ${done.length?`<details class="port-npc-fold"><summary>まちの記録を開く</summary><ol>${done.map(note=>
          `<li><b>DAY ${m.events[note.id]}　${note.title}</b><div>${note.story}</div></li>`).join('')}</ol></details>`:''}
      </section>`;
  }


  function open(id,selection) {
    if (!Object.prototype.hasOwnProperty.call(rooms,id)) return;
    const core=window.__JUN_CORE, hub=window.__JUN_RPG;
    let live=true, focus=id==='contacts'?Math.max(0,people.findIndex(p=>p.id===selection?.resident)):0;
    let cookGroup=kitchen?.filterGroup(selection?.group);
    const residence=isFreeFood()&&id==='kitchen'?window.__JUN_HOUSING?.current(window.__JUN_CORE?.getSave()):null;
    const roomTitle=residence&&residence.id!=='original'?residence.title+'｜台所':rooms[id];
    hub.openSubView(roomTitle,(body,refresh)=>{
      const el=document.createElement('div');
      el.className='port-days';
      body.append(el);
      const paint=(status='', prompt=null, restoreId='')=>{
        if (!live || !el.isConnected) return;
        const s=core.getSave();
        const changed=(id==='kitchen'||id==='store')&&reconcileFood(s);
        if (changed) {
          const persisted=core.persist(false);
          status=[status,changed.message,persisted?'':'保存できませんでした。'].filter(Boolean).join('　');
        }
        const d=read(s), c=calendar(s.day), wallet=s.walletYen;
        const rent=7-((s.day-1)%7);
        const housing=core.mode==='free'?window.__JUN_HOUSING?.current(s):null;
        const rentAmount=housing?.weekly??28000;
        const rentName=housing?.kind==='sale'?'住居維持費':'家賃';
        const quote=prompt?.item, offer=quote?offers.get(prompt.i):null;
        const view=kitchen?kitchenView(s,d):null, openedRecipe=kitchen?.lookup(prompt?.recipe);
        const selectedTool=kitchen?.utensils.find(u=>u.id===prompt?.tool);
        const letter=letters&&id==='contacts'&&letters.lookup(prompt?.letter);
        const mailbox=letters&&id==='contacts'&&(letter||prompt?.inbox);
        const kitchenRaw=s.rpg.portKitchen, pantryRaw=s.rpg.portDays;
        const move=prompt?.move;
        const drop=prompt?.drop, managed=d.food?.lots[prompt?.manage], dropLot=d.food?.lots[prompt?.lot];
        const event=prompt?.event;
        el.innerHTML=`
          ${nav(id)}
          <div class="port-date"><b>DAY ${int(s.day,1e8)}　${c.date ? c.date.label : c.season+'・'+c.weekday+'曜'}　${c.weatherLabel || c.weather}</b><span>${hub.TIME_SLOTS[s.rpg.timeSlot].label}</span></div>
          <p id="port-result" role="status" tabindex="-1"></p>
          ${quote?`<section class="port-board port-confirm" aria-labelledby="port-quote">
            <h3 id="port-quote" tabindex="-1">${quote.name}を購入</h3><p>お支払い：${money(quote.price)}</p>
            <div>財布　${money(wallet)} → <b>${money(wallet-quote.price)}</b></div>
            <p>${quote.unit?'冷蔵庫に'+quote.unit+'分入ります。'+(d.food?'消費期限は '+foodDate(expires(newLot(offer.kind,1,s.day,s.day)))+' まで。':''):'購入後に置く場所を選べます。'}購入後の返品はできません。</p>
            <button class="port-yes" id="port-confirm">${money(quote.price)}で購入する</button>
            <button id="port-cancel">やめる</button></section>`
            :drop!==undefined?`<section class="port-board port-confirm" aria-labelledby="port-quote">
              <h3 id="port-quote" tabindex="-1" aria-describedby="port-drop-warning">${pantry[drop].name}を1点手放しますか？</h3>
              <p id="port-drop-warning">${dropLot?storageLabels[dropLot.mode]+'のこの分は残り'+(dropLot.qty-1):'残り'+(d.stock[drop]-1)}点になります。元に戻せません。返金はありません。</p>
              <button id="port-cancel">やめる</button>
              <button id="port-drop-confirm" aria-describedby="port-drop-warning">1点手放す（返金なし）</button></section>`
            :managed?foodManage(s,managed)
            :event?`<section class="port-board port-confirm" aria-labelledby="port-quote">
              <h3 id="port-quote" tabindex="-1">${event.title}</h3><p>${event.note}</p>
              <p>約4時間。参加費・報酬なし。まちの記録に残ります。</p>
              <button id="port-cancel">また今度</button>
              <button class="port-yes" id="port-event-confirm">一緒に過ごす（約4時間）</button></section>`
            :move!==undefined?`<section class="port-board port-flat">${studio(s,d)}
              <h3 id="port-quote" tabindex="-1">${goods[move].name}をどこに置く？</h3>
              <p>先に置いていたものは収納に戻ります。</p>
              ${zones.map((z,i)=>`<button id="port-spot-${i}" ${d.spots[i]===move?'disabled':''}>${z}　／　${goods[d.spots[i]]?.name||'空き'}</button>`).join('')}
              <button id="port-pack" ${d.spots.includes(move)?'':'disabled'}>収納に戻す</button>
              <button id="port-cancel">あとで決める</button></section>`
            :openedRecipe?kitchen.detail(view,openedRecipe)
            :selectedTool?kitchen.toolQuote(selectedTool,wallet)
            :prompt?.tools&&kitchen?kitchen.toolShop(view,wallet)
            :prompt?.memo&&kitchen?kitchen.memo(view,id)
            :mailbox?(letter?letters.thread(letterView(s),letter):letters.inbox(letterView(s)))
            :panel(s,d,id,focus,cookGroup)}
          <details class="port-ledger"><summary>家計メモ　／　${rentName}まであと${rent}日</summary>
          <p>${rentName} ${money(rentAmount)} は DAY ${s.day+rent} の朝。今の財布だけで${wallet>=rentAmount?'払えます。':money(rentAmount-wallet)+'足りません。'}<br>
          ${s.rpg.momFoodDays>0?'実家のおかずであと'+int(s.rpg.momFoodDays,99)+'日分の食費が無料。':'朝の食費・雑費は別途 ¥1,000。'}<br>
          食材・家具の購入累計 ${money(d.spent)}。家賃滞納 ${money(s.rentArrears||0)}。</p></details>
          <button id="port-home">坂の上の自宅へ　→</button>`;
        wire(el);
        const result=el.querySelector('#port-result');
        result.textContent=status;
        if (restoreId && el.querySelector('#'+restoreId+':enabled')) {
          const target=el.querySelector('#'+restoreId);
          if (target.closest('details')) target.closest('details').open=true;
          target.focus();
        }
        else {
          body.scrollTop=0;
          if (prompt) el.querySelector('#port-quote, #port-letter-title')?.focus({preventScroll:true});
          else if (status) result.focus({preventScroll:true});
        }
        function bind(key,fn) {
          const btn=el.querySelector('#port-'+key);
          if (!btn) return;
          btn.onclick=()=>{
            if (!live || btn.disabled || !el.contains(btn)) return;
            if (core.getSave()!==s || wallet!==s.walletYen || d.mealDay!==s.day ||
              (kitchen&&(s.rpg.portKitchen!==kitchenRaw||s.rpg.portDays!==pantryRaw))) {
              refresh();paint('所持金や日付が変わりました。もう一度確認してください。');return;
            }
            fn();
          };
        }
        function save(message,log='',next=null) {
          s.rpg.portDays=d;
          if (log) hub.addDiary(log);
          if (!core.persist(false)) message+='　保存できませんでした。';
          refresh();
          paint(message,next);
        }
        function go(loc) { hub.closeSubView(); document.getElementById(loc).click(); }
        bind('home',()=>go('locHome'));
        bind('fish',()=>go('locQuay'));
        bind('work',()=>window.__JUN_LIFE.openHalowsShift());
        bind('cancel',()=>{
          if (dropLot) paint('',{manage:prompt.lot,origin:'port-lot-'+prompt.lot},'port-lot-drop');
          else if (selectedTool) paint('',{tools:true,origin:'port-recipe-tools'},'port-tool-'+selectedTool.id);
          else if (prompt?.memoBack) paint('',{memo:true,origin:'port-recipe-memo'},prompt.origin);
          else paint('',null,prompt.origin);
        });
        pantry.forEach((item,i)=>bind('drop-'+i,()=>{
          if (sum(d.stock)===marketCapacity && d.stock[i]) paint('',{drop:i,origin:'port-drop-'+i});
        }));
        if (d.food) {
          d.food.lots.forEach((lot,i)=>bind('lot-'+i,()=>paint('',{manage:i,origin:'port-lot-'+i})));
          for(const mode of Object.keys(storageLabels)) bind('keep-'+mode,()=>{
            if (!managed || managed.mode===mode) return;
            managed.remaining=lifeAt(managed,s.day);
            managed.at=s.day;
            managed.mode=mode;
            save(pantry[managed.kind].name+'を'+storageLabels[mode]+'へ。消費期限は '+foodDate(expires(managed))+' まで。');
          });
          bind('lot-drop',()=>{
            if (managed) paint('',{drop:managed.kind,lot:prompt.manage,origin:'port-lot-drop'});
          });
        }
        bind('drop-confirm',()=>{
          if (d.food ? !dropLot : sum(d.stock)!==marketCapacity) return;
          if (!removeFood(d,drop,dropLot)) return;
          const note=pantry[drop].name+'を1点手放した。';
          save(note+(d.food?'返金はありません。':'冷蔵庫に空きができました。'),note);
        });
        function quoteFor(key,origin,memoBack=false) {
          const item=offers.get(key)?.item;
          if (item && wallet>=item.price && available(s,d,key)) paint('',{item,i:key,origin,memoBack});
          else if (memoBack) paint('所持金と空きを確認してください。',{memo:true,origin:'port-recipe-memo'});
        }
        for (const key of offers.keys()) bind('buy-'+key,()=>quoteFor(key,'port-buy-'+key));
        bind('confirm',()=>{
          if (!offer || !available(s,d,prompt.i) || wallet<quote.price) {paint('所持金と空きを確認してください。');return}
          s.walletYen-=quote.price;
          d.spent+=quote.price;
          if (offer.kind!==undefined) addFood(s,d,offer.kind);
          else d.owned[offer.slot]=true;
          const receipt=quote.name+'を購入。残高 '+money(s.walletYen);
          save(receipt,quote.name+'を購入（−'+money(quote.price)+'）',
            prompt?.memoBack?{memo:true,origin:'port-recipe-memo'}:
              offer.kind!==undefined?null:{move:offer.slot,origin:'port-move-'+offer.slot});
          core.sfx.cashCount();
        });
        const cookSlot=s.rpg.timeSlot;
        const freshCook=()=>{
          if (cookSlot===s.rpg.timeSlot) return true;
          paint('時刻が変わりました。今の自炊枠を確認してください。');
          return false;
        };
        recipes.forEach((m,i)=>bind('cook-'+i,()=>{
          if (!freshCook()||!canCook(s,d,m)) return;
          const hp=cookMeal(s,d,m.needs.map(n=>[n,1]),m.fish?0:-1,m.hp,hub);
          if (hp===null) return;
          const log=m.name+'を食べた。HP＋'+hp;
          save(log+'　'+m.note,log);
        }));
        if (kitchen) {
          for (const section of kitchen.tabs) bind('cbook-'+section.id,()=>{
            cookGroup=section.id;
            paint('',null,'port-cbook-'+section.id);
          });
          for (const r of kitchen.recipes) bind('recipe-'+r.id,()=>paint('',{recipe:r.id,origin:'port-recipe-'+r.id}));
          bind('recipe-memo',()=>paint('',{memo:true,origin:'port-recipe-memo'}));
          bind('memo-kitchen',()=>open('kitchen'));
          bind('memo-shop',()=>open('store',{show:'memo'}));
          bind('recipe-tools',()=>{
            if (id==='store') paint('',{tools:true,origin:prompt?.memo?'port-recipe-memo':'port-recipe-tools',memoBack:!!prompt?.memo});
            else open('store',{show:'tools'});
          });
          function updateMemo(recipeId) {
            view.state.memo=recipeId;
            s.rpg.portKitchen=view.state;
            save(recipeId?'買い物メモに入れました。':'買い物メモから外しました。','',prompt);
          }
          bind('memo-save',()=>{if(openedRecipe)updateMemo(view.state.memo===openedRecipe.id?null:openedRecipe.id);});
          bind('memo-clear',()=>updateMemo(null));
          pantry.forEach((p,i)=>bind('memo-food-'+p.id,()=>quoteFor(foodKey(i),'port-memo-food-'+p.id,true)));
          for (const u of kitchen.utensils) bind('tool-'+u.id,()=>{
            if (!view.state.owned[u.id]&&wallet>=u.price)paint('',{tool:u.id,origin:'port-tool-'+u.id});
          });
          bind('tool-confirm',()=>{
            if (!selectedTool || view.state.owned[selectedTool.id] || wallet<selectedTool.price) return;
            s.walletYen-=selectedTool.price;
            d.spent+=selectedTool.price;
            view.state.owned[selectedTool.id]=true;
            s.rpg.portKitchen=view.state;
            save(selectedTool.name+'を購入しました。残高 '+money(s.walletYen),selectedTool.name+'を購入（−'+money(selectedTool.price)+'）',{tools:true,origin:'port-recipe-tools'});
            core.sfx.cashCount();
          });
          bind('cook-plan',()=>{
            if (!openedRecipe||!freshCook()) return;
            const check=kitchen.evaluate(kitchenView(s,d),openedRecipe);
            if (!check.ready) {paint('いまの自炊枠・材料・道具を確認してください。',prompt);return;}
            const hp=cookMeal(s,d,check.foods.map(need=>[pantry.findIndex(p=>p.id===need.id),need.qty]),check.fish,openedRecipe.hp,hub);
            if (hp===null) {paint('いまの自炊枠・材料・道具を確認してください。',prompt);return;}
            if (!view.state.made[openedRecipe.id]) view.state.made[openedRecipe.id]=s.day;
            s.rpg.portKitchen=view.state;
            const log=openedRecipe.name+'を食べた。HP＋'+hp;
            save(log+'　'+openedRecipe.note,log,prompt);
          });
        }
        bind('clean',()=>{
          if (d.clean===s.day) return;
          d.clean=s.day;
          save(c.weather==='雨'?'曇った窓を拭くと、雨粒の向こうに船が見えた。':'窓を開けたら、い草のにおいが戻ってきた。','畳を掃き、窓を拭いた。');
        });
        goods.forEach((g,i)=>bind('move-'+i,()=>{
          if (d.owned[i]) paint('',{move:i,origin:'port-move-'+i});
        }));
        function position(zone) {
          if (!d.owned[move]) return;
          d.spots=d.spots.map(i=>i===move?-1:i);
          if (zone>=0) d.spots[zone]=move;
          save(goods[move].name+'を'+(zone>=0?zones[zone]+'に置いた。':'しまった。'));
        }
        zones.forEach((z,i)=>bind('spot-'+i,()=>position(i)));
        bind('pack',()=>position(-1));
        if (letters&&id==='contacts') {
          const displayLetter=(key,status='')=>paint(status,{letter:key});
          function letterAction(key,action,reply) {
            const current=letters.step(letterView(s),key,action,reply);
            if (current) {
              s.rpg.portLetters=current.state;
              if (current.diary) hub.addDiary(current.diary);
              if (current.spendsTime) hub.advanceTimeSlot(1,{skipHappening:true});
              else if (!core.persist(false)) {
                displayLetter(key,'保存できませんでした。');
                return;
              }
              refresh();
            }
            displayLetter(key,action==='open'?'':!current?'今の便りの状態を確認してください。':
              action==='visit'?'日記に残しました。':action==='decline'?'今回は見送りました。':'返信しました。');
          }
          bind('letter-inbox',()=>paint('',{inbox:true}));
          bind('letter-contacts',()=>paint('',null,'port-letter-inbox'));
          for (const msg of letters.threads)bind('letter-thread-'+msg.id,()=>letterAction(msg.id,'open'));
          if (letter) {
            for (const option of letter.options)bind('letter-reply-'+option.id,()=>letterAction(letter.id,'reply',option.id));
            bind('letter-decline',()=>letterAction(letter.id,'decline'));
            bind('letter-visit',()=>letterAction(letter.id,'visit'));
          }
        }
        if (id==='contacts') {
          const m=readResidentMemory(s);
          const p=people[focus], i=focus;
          function openContact(index) {
            focus=index;
            paint();
            el.querySelector('#port-npc-name')?.focus();
          }
          people.forEach((_,index)=>bind('person-'+index,()=>openContact(index)));
          bind('npc-roster',()=>el.querySelector('#port-person-'+i)?.focus());
          function respond(topic) {
            const rel=readRelation(d,m,p,i);
            if (rel.talk===s.day) return;
            const row=memoryRow(m,p,i);
            (i<legacyPeople?rel:row).talk=s.day;
            row.history=[...row.history.filter(x=>x.day!==s.day),{day:s.day,topic,stage:rel.trust}].slice(-4);
            s.rpg.portResidentMemory=m;
            save(p.name+'に便りを送りました。');
            el.querySelector('#port-walk-'+i)?.focus();
          }
          function visit(event=null) {
            const rel=readRelation(d,m,p,i);
            const loc=residentLocation(p,i,s.day,s.rpg.timeSlot);
            if (rel.visit===s.day || !loc || s.rpg.timeSlot>=4) return;
            if (event ? !storyAvailable(event,s,d,m,p,i) : rel.talk!==s.day) {
              paint('今は会えません。今日の予定をもう一度確認してください。');
              return;
            }
            const row=i<legacyPeople?rel:memoryRow(m,p,i);
            row.visit=s.day;row.lastStage=rel.trust;
            const story=event?.story || p.story[rel.trust] ||
              '今日は遠回り。いつもの道にも初めて見る景色があった。';
            if (event) m.events[event.id]=s.day;
            else row.trust=Math.min(3,rel.trust+1);
            s.rpg.portDays=d;
            s.rpg.portResidentMemory=m;
            hub.addDiary(event ? 'まちの記録「'+event.title+'」：'+story :
              placeName[loc]+'で'+p.name+'と散歩。'+story);
            hub.advanceTimeSlot(1,{skipHappening:true});
            if (live) {refresh();paint(story)}
          }
          bind('reply-'+i,()=>respond(0));
          bind('ask-'+i,()=>respond(1));
          bind('walk-'+i,()=>visit());
          stories.forEach(note=>bind('event-'+note.id,()=>{
            if (storyAvailable(note,s,d,m,p,i)) paint('',{event:note,origin:'port-event-'+note.id});
          }));
          bind('event-confirm',()=>{ if (event) visit(event); });
        }
      };
      paint('',id==='store'&&kitchen&&['memo','tools'].includes(selection?.show) ?
        {[selection.show]:true,origin:'port-recipe-'+selection.show}:null);
      if (id==='store' && typeof selection?.item==='string') {
        const index=pantry.findIndex(row=>row.id===selection.item);
        if (index>=0)el.querySelector('#port-buy-'+foodKey(index))?.click();
      }
    },()=>{live=false});
  }
  // Physical market shelves have four fixed price-label atlas slots. The
  // expanded ingredients live at their existing checkout, not in that atlas.
  const catalog=()=>originalPantry.map(row=>({...row}));
  window.__JUN_PORT={calendar,neighbors,summary,open,home,feed,catalog,syncFood};
})();
