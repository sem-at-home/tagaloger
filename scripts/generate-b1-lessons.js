#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '..', 'content', 'lessons', 'b1');

// Lesson type distribution: 23 vocab, 23 grammar, 22 reading, 22 conversation
const lessonPlan = [];
const types = ['vocabulary', 'grammar', 'reading', 'conversation'];
for (let i = 11; i <= 100; i++) {
  const idx = (i - 11) % 4;
  lessonPlan.push({ seq: i, type: types[idx] });
}

const exerciseTypes = ['multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder'];


// ============================================================
// B1-level Tagalog vocabulary topics
// ============================================================
const vocabTopics = [
  { title: "Emotions and Feelings", intro: "In this lesson, you will learn how to express a wide range of emotions and feelings in Tagalog. Understanding emotional vocabulary is essential for meaningful conversations and building deeper connections with Filipino speakers.",
    words: [
      { word: "nagagalit", note: "Tagalog word meaning angry or getting angry, derived from root 'galit'. The nag- prefix with reduplication indicates an ongoing emotional state.", related: ["galit","inis","yamot"] },
      { word: "nalulungkot", note: "Means sad or feeling sad, from root 'lungkot' (sadness). Very common in expressing emotional states in everyday Filipino conversation.", related: ["lungkot","dalamhati","pighati"] },
      { word: "natatakot", note: "Means afraid or scared, from root 'takot' (fear). Uses the na- prefix with reduplication to show an ongoing feeling of fear.", related: ["takot","sindak","pangamba"] },
      { word: "masaya", note: "Adjective meaning happy or joyful. One of the most commonly used positive emotion words in everyday Filipino conversation and culture.", related: ["saya","tuwa","ligaya"] }
    ]
  },
  { title: "Food and Cooking", intro: "Filipino cuisine is rich and diverse, blending indigenous, Spanish, Chinese, and American influences. This lesson covers essential food and cooking vocabulary that will help you navigate Filipino kitchens, restaurants, and street food stalls.",
    words: [
      { word: "sangkap", note: "Tagalog word meaning ingredient. Used when discussing recipes and cooking methods. Essential vocabulary for Filipino cuisine discussions.", related: ["lutuin","resipe","timpla"] },
      { word: "ihaw", note: "Tagalog word meaning to grill or barbecue. Grilling is a very popular cooking method in the Philippines, especially for street food.", related: ["inihaw","uling","barbecue"] },
      { word: "prito", note: "Borrowed from Spanish 'frito', meaning fried. Frying is one of the most common cooking methods in Filipino home cooking.", related: ["pritong","mantika","kawali"] },
      { word: "sabaw", note: "Tagalog word meaning broth or soup. Many beloved Filipino dishes are soup-based like sinigang, tinola, and nilaga.", related: ["sinigang","tinola","nilaga"] }
    ]
  },
  { title: "Education and School Life", intro: "Education is highly valued in Filipino culture, and many families make significant sacrifices to ensure their children receive a good education. This lesson covers vocabulary related to school life, academic activities, and the Philippine education system.",
    words: [
      { word: "paaralan", note: "Tagalog word for school, derived from 'aral' (lesson/study). Schools in the Philippines follow a K-12 system similar to the American model.", related: ["eskwela","mag-aral","guro"] },
      { word: "takdang-aralin", note: "Compound word meaning homework or assignment. 'Takda' means assigned and 'aralin' means lesson. Very commonly used by Filipino students.", related: ["proyekto","pagsusulit","gawain"] },
      { word: "guro", note: "Tagalog word for teacher. Teachers are highly respected in Filipino culture and are often addressed as 'Ma'am' or 'Sir'.", related: ["titser","propesor","instruktor"] },
      { word: "klase", note: "Borrowed from Spanish 'clase', meaning class or classroom session. Used for both the physical room and the lesson period.", related: ["silid-aralan","leksyon","talakayan"] }
    ]
  },
  { title: "Shopping and Money", intro: "Shopping in the Philippines ranges from modern malls to traditional wet markets and street vendors. This lesson teaches you essential vocabulary for buying, selling, bargaining, and handling money in various Filipino shopping contexts.",
    words: [
      { word: "tindahan", note: "Tagalog word for store or shop, derived from 'tinda' (to sell). Can refer to anything from a small neighborhood store to a larger establishment.", related: ["tinda","bentahan","palengke"] },
      { word: "presyo", note: "Borrowed from Spanish 'precio', meaning price. Used in everyday transactions and bargaining, which is common in Philippine markets.", related: ["halaga","bayad","tawad"] },
      { word: "sukli", note: "Tagalog word for change (money returned after payment). Getting exact change can sometimes be challenging in small Philippine stores.", related: ["barya","bayad","pera"] },
      { word: "tawad", note: "Tagalog word meaning discount or to bargain. Bargaining is a common practice in Philippine wet markets and street vendors.", related: ["diskwento","presyo","bawas"] }
    ]
  },
  { title: "Weather and Climate", intro: "The Philippines has a tropical maritime climate with two main seasons: the wet season and the dry season. Understanding weather vocabulary is essential for daily life, as weather significantly impacts transportation, agriculture, and social activities.",
    words: [
      { word: "bagyo", note: "Tagalog word for typhoon or storm. The Philippines experiences an average of 20 typhoons per year, making this essential vocabulary.", related: ["unos","baha","hangin"] },
      { word: "tag-ulan", note: "Tagalog compound word meaning rainy season. 'Tag-' is a prefix meaning season and 'ulan' means rain. Runs roughly from June to November.", related: ["ulan","basa","payong"] },
      { word: "tag-init", note: "Tagalog compound word meaning summer or hot season. 'Init' means heat. The hot dry season runs from March to May in the Philippines.", related: ["init","mainit","araw"] },
      { word: "baha", note: "Tagalog word for flood. Flooding is a common problem during the rainy season, especially in low-lying areas of Metro Manila.", related: ["tubig","binaha","lumikas"] }
    ]
  },
  { title: "Family Relationships", intro: "Filipino families are typically close-knit and extended, with multiple generations often living together. This lesson covers vocabulary for family relationships, including terms that reflect the unique structure of Filipino family dynamics.",
    words: [
      { word: "pamangkin", note: "Tagalog word for nephew or niece. Filipino families maintain close relationships with extended family members including nieces and nephews.", related: ["tito","tita","pinsan"] },
      { word: "biyenan", note: "Tagalog word for parent-in-law (mother-in-law or father-in-law). In-law relationships are very important in Filipino family culture.", related: ["manugang","asawa","kasal"] },
      { word: "hipag", note: "Tagalog word for sister-in-law. Filipino culture has specific terms for various in-law relationships that English often lacks.", related: ["bayaw","kapatid","pamilya"] },
      { word: "ninong", note: "Tagalog word for godfather. Godparents play a significant role in Filipino culture, especially during baptisms and weddings.", related: ["ninang","inaanak","binyag"] }
    ]
  },
  { title: "Technology and Communication", intro: "The Philippines is one of the most active countries on social media, and Filipinos are known for their love of technology and communication. This lesson covers vocabulary related to modern technology, the internet, and digital communication.",
    words: [
      { word: "cellphone", note: "Used as a loanword in Tagalog for mobile phone. The Philippines is known as the 'texting capital of the world' due to heavy mobile phone usage.", related: ["telepono","text","tawag"] },
      { word: "internet", note: "Used as a loanword in Tagalog. Internet access has grown rapidly in the Philippines, with social media being extremely popular among Filipinos.", related: ["wifi","data","online"] },
      { word: "mag-post", note: "Tagalog verb using English loanword 'post' with mag- prefix, meaning to post on social media. Filipinos are among the most active social media users globally.", related: ["i-share","mag-upload","mag-comment"] },
      { word: "password", note: "Used as a loanword in Tagalog for password or security code. Digital security awareness is growing in the Philippines.", related: ["account","log-in","username"] }
    ]
  },
  { title: "Sports and Recreation", intro: "Filipinos are passionate about sports, with basketball being the most popular sport in the country. This lesson covers vocabulary related to sports, games, and recreational activities that are popular in the Philippines.",
    words: [
      { word: "basketbol", note: "Tagalog adaptation of basketball. Basketball is by far the most popular sport in the Philippines, with courts found in almost every barangay.", related: ["laro","koponan","manlalaro"] },
      { word: "palaro", note: "Tagalog word for games or sports event. Often refers to organized sporting events or competitions at school or community level.", related: ["laro","paligsahan","atleta"] },
      { word: "manlalaro", note: "Tagalog word for player or athlete. Derived from 'laro' (play/game) with the mang- prefix indicating a person who does the action.", related: ["atleta","koponan","kalaban"] },
      { word: "panalo", note: "Tagalog word meaning win or victory. Used in both sports and general contexts to describe winning or success.", related: ["talo","kampeon","puntos"] }
    ]
  },
  { title: "Housing and Home Life", intro: "Filipino homes range from modern condominiums in cities to traditional nipa huts in rural areas. This lesson covers vocabulary related to housing, home furnishings, and domestic life that will help you discuss living situations in Tagalog.",
    words: [
      { word: "bahay", note: "The basic Tagalog word for house or home. 'Bahay' is one of the first words Filipino children learn and carries deep cultural significance.", related: ["tirahan","tahanan","pamamahay"] },
      { word: "upa", note: "Tagalog word for rent. Many Filipinos in urban areas rent their homes. 'Mag-upa' means to rent, 'nangungupahan' means tenant.", related: ["bayad","kontrata","may-ari"] },
      { word: "kapitbahay", note: "Tagalog word for neighbor. Filipino neighborhoods are known for their close community bonds and the concept of 'bayanihan' (communal help).", related: ["kapit","bahay","komunidad"] },
      { word: "kusina", note: "Borrowed from Spanish 'cocina', meaning kitchen. The kitchen is often the heart of a Filipino home where family gathers.", related: ["lutuan","kalan","mesa"] }
    ]
  },
  { title: "Nature and Environment", intro: "The Philippines is one of the world's most biodiverse countries, with unique flora and fauna found nowhere else on Earth. This lesson covers vocabulary related to nature, the environment, and ecological awareness in the Filipino context.",
    words: [
      { word: "kalikasan", note: "Tagalog word for nature or the natural environment. Environmental awareness is growing in the Philippines due to climate change impacts.", related: ["kapaligiran","likas","yaman"] },
      { word: "kagubatan", note: "Tagalog word for forest, derived from 'gubat' (forest/jungle). The Philippines has significant tropical rainforests that are home to unique species.", related: ["gubat","puno","halaman"] },
      { word: "dagat", note: "Tagalog word for sea or ocean. The Philippines is an archipelago of over 7,000 islands surrounded by the Pacific Ocean and South China Sea.", related: ["karagatan","alon","dalampasigan"] },
      { word: "hayop", note: "Tagalog word for animal. The Philippines is home to many endemic species including the Philippine eagle and the tarsier.", related: ["ibon","isda","insekto"] }
    ]
  },
  { title: "Celebrations and Traditions", intro: "Filipino culture is rich with celebrations and traditions that blend indigenous, Spanish, and American influences. This lesson covers vocabulary related to festivals, holidays, and cultural practices that are central to Filipino identity.",
    words: [
      { word: "pista", note: "Borrowed from Spanish 'fiesta', meaning festival or feast day. Every town in the Philippines has an annual fiesta celebrating its patron saint.", related: ["pagdiriwang","handaan","selebrasyon"] },
      { word: "pasko", note: "Borrowed from Spanish 'Pascua', meaning Christmas. The Philippines has the longest Christmas season in the world, starting as early as September.", related: ["Parol","Noche Buena","regalo"] },
      { word: "handaan", note: "Tagalog word for feast or banquet. Filipinos are known for their generous hospitality and elaborate food preparations during celebrations.", related: ["pagkain","salu-salo","handa"] },
      { word: "bayanihan", note: "Tagalog word for communal unity and cooperation. Traditionally refers to the practice of neighbors helping move a house to a new location.", related: ["tulong","samahan","komunidad"] }
    ]
  },
  { title: "Clothing and Fashion", intro: "Filipino fashion blends traditional garments with modern Western styles. This lesson covers vocabulary related to clothing, fashion, and personal appearance that will help you discuss what people wear in various Filipino contexts.",
    words: [
      { word: "damit", note: "The general Tagalog word for clothes or clothing. 'Damit' can refer to any garment and is one of the most basic fashion vocabulary words.", related: ["kasuotan","tela","suot"] },
      { word: "barong", note: "Short for 'Barong Tagalog', the traditional formal shirt for Filipino men. Made of lightweight fabric, it is worn untucked over an undershirt.", related: ["terno","Filipiniana","pormal"] },
      { word: "tela", note: "Borrowed from Spanish 'tela', meaning fabric or cloth. The Philippines has a rich textile tradition including piña and jusi fabrics.", related: ["damit","tahi","sinulid"] },
      { word: "palda", note: "Borrowed from Spanish 'falda', meaning skirt. Used in everyday Tagalog to refer to any type of skirt or similar garment.", related: ["blusa","bestida","pantalon"] }
    ]
  },
  { title: "Music and Entertainment", intro: "Filipinos are known for their love of music and entertainment. Karaoke is a national pastime, and the Philippines has produced many internationally recognized singers and performers. This lesson covers vocabulary related to music, entertainment, and the arts.",
    words: [
      { word: "tugtugin", note: "Tagalog word for music or musical piece. Derived from 'tugtog' (to play music). Filipino music spans traditional kulintang to modern OPM (Original Pilipino Music).", related: ["tugtog","kanta","awit"] },
      { word: "mang-aawit", note: "Tagalog word for singer, derived from 'awit' (song) with mang- prefix. The Philippines is known for producing world-class singers.", related: ["awit","kanta","boses"] },
      { word: "palabas", note: "Tagalog word for show or performance. Can refer to TV shows, movies, theater performances, or any public entertainment.", related: ["pelikula","dula","konsiyerto"] },
      { word: "sayaw", note: "Tagalog word for dance. Traditional Filipino dances include tinikling (bamboo dance) and singkil, alongside modern dance forms.", related: ["sumayaw","mananayaw","musika"] }
    ]
  },
  { title: "Religion and Beliefs", intro: "The Philippines is the only predominantly Christian country in Asia, with about 80% of the population being Roman Catholic. This lesson covers vocabulary related to religion, spiritual practices, and beliefs that play a central role in Filipino daily life.",
    words: [
      { word: "simbahan", note: "Tagalog word for church. The Philippines has many historic churches, some dating back to the Spanish colonial period and recognized as UNESCO World Heritage Sites.", related: ["misa","pari","dasal"] },
      { word: "dasal", note: "Tagalog word for prayer. Prayer is an important part of daily life for many Filipinos, with families often praying together before meals.", related: ["manalangin","panalangin","rosaryo"] },
      { word: "pananampalataya", note: "Tagalog word for faith or belief. Derived from 'sampalataya' (to believe). Faith plays a central role in Filipino culture and daily decisions.", related: ["paniniwala","relihiyon","debosyon"] },
      { word: "kapistahan", note: "Tagalog word for feast day or religious celebration. Many Filipino towns celebrate their patron saint's feast day with processions and festivities.", related: ["pista","prusisyon","santo"] }
    ]
  },
  { title: "Government and Civic Life", intro: "Understanding government and civic vocabulary is important for participating in Filipino society. This lesson covers terms related to government structure, civic duties, and public services that are commonly discussed in Philippine media and daily life.",
    words: [
      { word: "gobyerno", note: "Borrowed from Spanish 'gobierno', meaning government. The Philippine government follows a presidential system with three branches of government.", related: ["pamahalaan","batas","opisyal"] },
      { word: "halalan", note: "Tagalog word for election. Elections in the Philippines are major events with high voter turnout and passionate political engagement.", related: ["bumoto","kandidato","kampanya"] },
      { word: "batas", note: "Tagalog word for law or legislation. Understanding basic legal vocabulary is important for civic participation in the Philippines.", related: ["batas-bayan","regulasyon","karapatan"] },
      { word: "barangay", note: "The smallest administrative division in the Philippines. Each barangay has its own elected officials and serves as the basic unit of governance.", related: ["kapitan","tanod","komunidad"] }
    ]
  },
  { title: "Arts and Crafts", intro: "The Philippines has a rich artistic heritage that includes traditional weaving, woodcarving, pottery, and modern visual arts. This lesson covers vocabulary related to arts, crafts, and creative expression in Filipino culture.",
    words: [
      { word: "sining", note: "Tagalog word for art or artistic expression. Filipino art encompasses traditional crafts, modern visual arts, and performing arts.", related: ["likhain","obra","gawa"] },
      { word: "pintura", note: "Borrowed from Spanish 'pintura', meaning painting or paint. The Philippines has produced internationally recognized painters like Juan Luna and Fernando Amorsolo.", related: ["larawan","kulay","pintor"] },
      { word: "ukit", note: "Tagalog word for carving or engraving. Wood carving is a traditional Filipino craft, especially among the Ifugao and other indigenous groups.", related: ["inukit","kahoy","eskultura"] },
      { word: "habi", note: "Tagalog word for weave or woven fabric. Traditional Filipino weaving produces beautiful textiles like the T'nalak of the T'boli people.", related: ["tela","sinulid","manghahabi"] }
    ]
  },
  { title: "Animals and Pets", intro: "Filipinos have a deep connection with animals, both as pets and as part of daily agricultural life. This lesson covers vocabulary related to common animals, pets, and animal care that you will encounter in Filipino conversations.",
    words: [
      { word: "alagang hayop", note: "Tagalog phrase meaning pet animal. 'Alaga' means to take care of and 'hayop' means animal. Filipinos commonly keep dogs, cats, and fish as pets.", related: ["alaga","hayop","aso"] },
      { word: "kalabaw", note: "Tagalog word for water buffalo (carabao). The carabao is the national animal of the Philippines and is essential in rice farming.", related: ["baka","kambing","manok"] },
      { word: "ibon", note: "Tagalog word for bird. The Philippines is home to many endemic bird species including the critically endangered Philippine eagle.", related: ["agila","maya","loro"] },
      { word: "isda", note: "Tagalog word for fish. As an archipelago, the Philippines has a rich fishing tradition and fish is a staple in the Filipino diet.", related: ["pangingisda","mangingisda","dagat"] }
    ]
  },
  { title: "Time and Schedules", intro: "Understanding how to discuss time, schedules, and appointments is essential for daily life in the Philippines. This lesson covers vocabulary related to time expressions, scheduling, and the concept of 'Filipino time' in social contexts.",
    words: [
      { word: "iskedyul", note: "Borrowed from English 'schedule'. Used in both formal and informal contexts to discuss plans, appointments, and timetables in the Philippines.", related: ["plano","takdang-oras","appointment"] },
      { word: "maaga", note: "Tagalog word meaning early. Being early is valued in professional settings, though social gatherings often follow 'Filipino time' (arriving later than scheduled).", related: ["huli","oras","takdang-oras"] },
      { word: "huli", note: "Tagalog word meaning late. 'Filipino time' is a cultural concept where arriving 15-30 minutes late to social events is considered normal.", related: ["maaga","oras","antala"] },
      { word: "palagi", note: "Tagalog word meaning always or frequently. Used to describe habitual actions or recurring events in daily conversation.", related: ["lagi","madalas","paminsan-minsan"] }
    ]
  },
  { title: "Workplace Communication", intro: "Effective workplace communication in the Philippines often involves a mix of Tagalog and English, known as 'Taglish'. This lesson covers vocabulary and expressions commonly used in Filipino professional settings and office environments.",
    words: [
      { word: "ulat", note: "Tagalog word for report. In Filipino workplaces, reports may be written in English but discussed in Tagalog or Taglish during meetings.", related: ["dokumento","presentasyon","datos"] },
      { word: "deadline", note: "Used as a loanword in Tagalog for deadline. Meeting deadlines is important in Filipino professional culture, especially in BPO and corporate settings.", related: ["takdang-oras","palugit","submission"] },
      { word: "katrabaho", note: "Tagalog word for coworker or colleague. Derived from 'trabaho' (work) with 'ka-' prefix meaning companion. Workplace relationships are valued in Filipino culture.", related: ["kasamahan","empleyado","opismate"] },
      { word: "sahod", note: "Tagalog word for salary or wages. Similar to 'sweldo' but more commonly used in informal conversation about pay.", related: ["sweldo","bayad","kita"] }
    ]
  },
  { title: "Philippine Geography", intro: "The Philippines is an archipelago of over 7,600 islands located in Southeast Asia. This lesson covers vocabulary related to Philippine geography, regions, and natural landmarks that will help you discuss locations and travel within the country.",
    words: [
      { word: "kapuluan", note: "Tagalog word for archipelago or group of islands. The Philippines is the world's fifth-largest island country with three main island groups: Luzon, Visayas, and Mindanao.", related: ["isla","pulo","dagat"] },
      { word: "bulkan", note: "Borrowed from Spanish 'volcán', meaning volcano. The Philippines has many active volcanoes including Mayon, Taal, and Pinatubo.", related: ["bundok","lava","pagsabog"] },
      { word: "ilog", note: "Tagalog word for river. Major rivers in the Philippines include the Pasig River in Manila and the Cagayan River, the longest in the country.", related: ["batis","lawa","talon"] },
      { word: "lalawigan", note: "Tagalog word for province. The Philippines is divided into 81 provinces grouped into 17 regions across the three main island groups.", related: ["rehiyon","lungsod","bayan"] }
    ]
  },
  { title: "Media and News", intro: "Filipinos are avid consumers of media, from television and radio to social media and online news. This lesson covers vocabulary related to media, journalism, and news that will help you follow and discuss current events in Tagalog.",
    words: [
      { word: "balita", note: "Tagalog word for news. Filipino news programs are broadcast in both Tagalog and English, with major networks like ABS-CBN and GMA.", related: ["pahayagan","ulat","impormasyon"] },
      { word: "pahayagan", note: "Tagalog word for newspaper. Derived from 'pahayag' (statement/declaration). Major Philippine newspapers include the Philippine Daily Inquirer and Manila Bulletin.", related: ["balita","diyaryo","artikulo"] },
      { word: "patalastas", note: "Tagalog word for advertisement or announcement. Filipino advertising often uses humor and emotional storytelling to connect with audiences.", related: ["anunsyo","komersyal","promosyon"] },
      { word: "mamamahayag", note: "Tagalog word for journalist or reporter. Derived from 'pahayag' (statement). Press freedom is an important topic in Philippine civic discourse.", related: ["reporter","manunulat","editor"] }
    ]
  },
  { title: "Banking and Finance", intro: "Understanding banking and financial vocabulary is essential for managing money in the Philippines. This lesson covers terms related to banking services, financial transactions, and money management commonly used in Filipino daily life.",
    words: [
      { word: "bangko", note: "Borrowed from Spanish 'banco', meaning bank. Major banks in the Philippines include BDO, BPI, and Metrobank. Digital banking is growing rapidly.", related: ["account","deposito","withdrawal"] },
      { word: "ipon", note: "Tagalog word for savings. 'Mag-ipon' means to save money. Financial literacy and saving habits are increasingly promoted in the Philippines.", related: ["tipid","deposito","puhunan"] },
      { word: "utang", note: "Tagalog word for debt or loan. 'Utang na loob' (debt of gratitude) is a deeply important cultural concept in Filipino society.", related: ["pautang","bayad","interes"] },
      { word: "puhunan", note: "Tagalog word for capital or investment. Small business entrepreneurship is very common in the Philippines, from sari-sari stores to online selling.", related: ["negosyo","kita","tubo"] }
    ]
  },
  { title: "Law and Justice", intro: "Understanding legal vocabulary is important for navigating civic life in the Philippines. This lesson covers terms related to the legal system, rights, and justice that are commonly discussed in Filipino media and everyday conversations.",
    words: [
      { word: "abogado", note: "Borrowed from Spanish 'abogado', meaning lawyer or attorney. Lawyers in the Philippines must pass the Philippine Bar Examination to practice law.", related: ["hukom","korte","kaso"] },
      { word: "karapatan", note: "Tagalog word for right or rights. The Philippine Constitution guarantees fundamental rights including freedom of speech and due process.", related: ["kalayaan","batas","proteksyon"] },
      { word: "korte", note: "Borrowed from Spanish 'corte', meaning court. The Philippine judicial system includes municipal courts, regional trial courts, and the Supreme Court.", related: ["hukom","kaso","hatol"] },
      { word: "saksi", note: "Tagalog word for witness. Witnesses play an important role in the Philippine legal system, both in criminal and civil proceedings.", related: ["patunay","testimonya","ebidensya"] }
    ]
  }
];


// ============================================================
// B1-level Tagalog grammar topics
// ============================================================
const grammarTopics = [
  { title: "Mag- vs. -Um- Verb Focus", intro: "Tagalog has two main actor-focus verb forms: mag- verbs and -um- verbs. Understanding when to use each form is crucial for speaking natural Tagalog. This lesson explores the differences between these two verb types and their aspect forms.",
    rule: { explanation: "Mag- and -um- are both actor-focus verb affixes in Tagalog, but they are not interchangeable. Mag- verbs often imply deliberate or sustained action, while -um- verbs tend to describe spontaneous or single-instance actions. Some verbs exist in both forms with different meanings: 'magluto' (to cook, general) vs. 'lumuto' (to cook something specific).", examples: ["Nagluto siya ng adobo para sa pamilya. (She cooked adobo for the family — deliberate, sustained action)", "Kumain na siya ng tanghalian. (She already ate lunch — single completed action)", "Naglalakad siya papunta sa opisina araw-araw. (She walks to the office every day — habitual action)", "Lumakad siya papunta sa tindahan. (She walked to the store — single instance)", "Mag-aral ka nang mabuti para sa pagsusulit. (Study well for the exam — deliberate sustained effort)", "Umalis na siya kaninang umaga. (She left this morning — single completed departure)"] }
  },
  { title: "Object Focus with -In and I- Verbs", intro: "While actor-focus verbs highlight who does the action, object-focus verbs highlight what receives the action. This lesson covers the -in and i- verb forms, which are essential for expressing actions from the perspective of the object.",
    rule: { explanation: "Object-focus verbs in Tagalog shift the focus from the actor to the object of the action. The -in suffix and i- prefix are the two main object-focus markers. -In verbs focus on the direct object (the thing being acted upon), while i- verbs focus on the beneficiary or instrument. Completed: -in becomes in-...-in or -in; i- becomes i-...-in or ipinag-. Ongoing: -in becomes -in with reduplication; i- becomes i- with reduplication.", examples: ["Kinain niya ang mansanas. (She ate the apple — focus on apple)", "Ibinigay niya ang regalo sa kaibigan. (She gave the gift to her friend — focus on gift)", "Niluluto niya ang adobo ngayon. (She is cooking the adobo now — ongoing, focus on adobo)", "Isinulat niya ang liham para sa kanyang ina. (She wrote the letter for her mother — focus on letter)", "Binasa niya ang libro kagabi. (She read the book last night — focus on book)", "Inilagay niya ang pagkain sa mesa. (She put the food on the table — focus on food)"] }
  },
  { title: "Causative Verbs with Magpa- and Pa-...-In", intro: "Causative verbs express the idea of having someone else do an action for you. This is a very common construction in Tagalog and is essential for polite requests and describing delegated actions in everyday Filipino life.",
    rule: { explanation: "Causative verbs in Tagalog use the prefix magpa- (actor focus) or pa-...-in (object focus) to express 'to have someone do something' or 'to allow someone to do something'. Magpa- focuses on the person requesting the action, while pa-...-in focuses on the person performing it. Completed: nagpa-; Ongoing: nagpapa-; Contemplated: magpapa-. These forms are essential for polite requests and service-related conversations.", examples: ["Nagpagupit siya ng buhok kahapon. (She had her hair cut yesterday)", "Magpapatingin siya sa doktor bukas. (She will have herself checked by the doctor tomorrow)", "Nagpapaluto siya ng pagkain sa katulong. (She is having the helper cook food)", "Pinapagawa niya ang bahay sa karpintero. (She is having the carpenter build the house)", "Nagpapadala siya ng pera sa kanyang pamilya. (She sends money to her family — has it sent)", "Ipinagawa niya ang mesa sa karpintero. (She had the carpenter make the table)"] }
  },
  { title: "Linkers: Na/-Ng and Sa", intro: "Linkers are small but essential words in Tagalog that connect modifiers to the words they describe. Mastering linkers is key to forming natural-sounding phrases and sentences at the B1 level and beyond.",
    rule: { explanation: "Tagalog uses linkers to connect adjectives, numbers, and other modifiers to nouns. The linker 'na' is used after words ending in a consonant (except n), while '-ng' is attached to words ending in a vowel or n. 'Sa' is used as a locative or directional marker. Examples: 'malaking bahay' (big house — malaki + -ng), 'magandang babae' (beautiful woman — maganda + -ng), 'mabait na bata' (kind child — mabait + na).", examples: ["Malaking bahay ang binili niya. (She bought a big house — malaki + -ng)", "Mabait na bata ang anak niya. (Her child is a kind kid — mabait + na)", "Tatlong araw ang bakasyon namin. (Our vacation is three days — tatlo + -ng)", "Masarap na pagkain ang niluto niya. (She cooked delicious food — masarap + na)", "Bagong damit ang suot niya. (She is wearing new clothes — bago + -ng)", "Mahusay na guro si Ginoong Santos. (Mr. Santos is an excellent teacher — mahusay + na)"] }
  },
  { title: "Existential Sentences: May/Mayroon and Wala", intro: "Existential sentences express the existence or non-existence of something. In Tagalog, 'may' and 'mayroon' indicate existence while 'wala' indicates absence. These constructions are fundamental to everyday Filipino communication.",
    rule: { explanation: "May/Mayroon and Wala are existential markers in Tagalog. 'May' is the short form used before nouns directly, while 'Mayroon' is the full form used before pronouns or at the start of sentences. 'Wala' is the negative counterpart meaning 'there is no' or 'does not have'. May/Mayroon + noun = there is/has; Wala + noun = there is no/does not have. 'Wala' can also combine with 'pa' (yet) or 'na' (anymore).", examples: ["May pagkain sa mesa. (There is food on the table)", "Mayroon siyang kotse. (She has a car — full form before pronoun)", "Wala siyang pera. (She has no money)", "May klase ba tayo bukas? (Do we have class tomorrow?)", "Wala na siyang trabaho. (She no longer has a job — wala + na)", "Mayroon pa bang tiket? (Are there still tickets? — mayroon + pa + ba)"] }
  },
  { title: "Conditional Sentences with Kung and Kapag", intro: "Conditional sentences allow you to express hypothetical situations, possibilities, and cause-and-effect relationships. This lesson covers the use of 'kung' and 'kapag' to form conditional statements in Tagalog.",
    rule: { explanation: "Tagalog uses 'kung' and 'kapag' to introduce conditional clauses. 'Kung' is used for hypothetical or uncertain conditions (similar to English 'if'), while 'kapag' is used for conditions that are expected or habitual (similar to 'when/whenever'). 'Kung' can be used with any aspect, while 'kapag' typically pairs with contemplated or habitual actions. Both can appear at the beginning or middle of a sentence.", examples: ["Kung may oras ako, pupunta ako sa palengke. (If I have time, I will go to the market)", "Kapag umuulan, nagdadala ako ng payong. (When it rains, I bring an umbrella)", "Kung gusto mo, samahan kita. (If you want, I will accompany you)", "Kapag Sabado, naglilinis kami ng bahay. (When it is Saturday, we clean the house)", "Kung siya ang nagtanong, sasagutin ko. (If she asked, I would answer)", "Kapag dumating siya, sabihin mo sa akin. (When she arrives, tell me)"] }
  },
  { title: "Comparative and Superlative Forms", intro: "Comparing things is a fundamental part of communication. This lesson covers how to form comparative and superlative expressions in Tagalog using 'mas', 'higit', 'pinaka-', and other comparison markers.",
    rule: { explanation: "Tagalog forms comparatives using 'mas' (more) or 'higit na' (more/greater) before adjectives, and superlatives using 'pinaka-' as a prefix. Equality is expressed with 'kasing-' + adjective root. 'Kaysa' (than) introduces the object of comparison. Unlike English, Tagalog does not change the adjective form — the comparison markers do all the work.", examples: ["Mas malaki ang bahay niya kaysa sa bahay ko. (Her house is bigger than my house)", "Pinakamataas siya sa klase. (She is the tallest in the class)", "Kasingganda niya ang kanyang ina. (She is as beautiful as her mother)", "Higit na mahalaga ang kalusugan kaysa sa pera. (Health is more important than money)", "Mas masarap ang adobo kaysa sa sinigang para sa akin. (Adobo is more delicious than sinigang for me)", "Pinakamagaling siyang manlalaro sa koponan. (She is the best player on the team)"] }
  },
  { title: "Passive Voice Constructions", intro: "Tagalog makes extensive use of passive voice constructions, more so than English. Understanding passive forms is essential for natural-sounding Tagalog, as many everyday expressions use passive rather than active voice.",
    rule: { explanation: "Tagalog passive voice shifts focus from the actor to the object, location, or beneficiary of an action. The main passive markers are: -in (direct object focus), i- (benefactive/instrumental focus), and -an (locative/directional focus). Each has its own set of aspect forms. Passive constructions are very common in Tagalog and are often preferred over active voice in everyday speech.", examples: ["Binili niya ang libro sa tindahan. (The book was bought by her at the store — -in focus)", "Ibinili niya ako ng libro. (She bought me a book — i- benefactive focus)", "Binilhan niya ng libro ang tindahan. (She bought a book at the store — -an locative focus)", "Kinain ng bata ang mansanas. (The apple was eaten by the child)", "Isinulat niya ang liham para sa kanyang ina. (The letter was written by her for her mother)", "Nilutuan niya ng adobo ang kanyang pamilya. (She cooked adobo for her family — -an focus)"] }
  },
  { title: "Expressing Ability with Maka- and Naka-", intro: "The maka-/naka- verb forms express ability, accidental actions, or achievement in Tagalog. These forms are essential for discussing what you can do, what you managed to do, or what happened accidentally.",
    rule: { explanation: "Maka- and naka- are actor-focus verb prefixes that express ability or accidental action. Naka- indicates completed ability (was able to / managed to), nakaka- indicates ongoing ability (can / is able to), and maka- indicates contemplated ability (will be able to). These forms can also express accidental actions: 'nakatulog' can mean 'fell asleep accidentally'. The object-focus counterpart uses ma-...-an or ma-.", examples: ["Nakakain na ba siya? (Has she been able to eat already?)", "Nakakakita siya nang malinaw ngayon. (She can see clearly now)", "Makakadalo siya sa pulong bukas. (She will be able to attend the meeting tomorrow)", "Nakatulog siya sa klase. (She fell asleep in class — accidental)", "Nakabili siya ng bagong cellphone. (She was able to buy a new cellphone)", "Hindi siya makakain dahil sa sakit ng ngipin. (She cannot eat because of her toothache)"] }
  },
  { title: "Conjunctions and Complex Sentences", intro: "Building complex sentences requires connecting clauses with conjunctions. This lesson covers the most important Tagalog conjunctions that will help you express more sophisticated ideas and create longer, more natural-sounding sentences.",
    rule: { explanation: "Tagalog conjunctions connect clauses and ideas. Key conjunctions include: 'at' (and), 'pero/ngunit' (but), 'o' (or), 'dahil/sapagkat' (because), 'kaya' (so/therefore), 'habang' (while), 'bago' (before), 'pagkatapos' (after), 'upang/para' (in order to), and 'kahit' (even though/although). These conjunctions allow speakers to form complex sentences expressing cause-effect, contrast, sequence, and purpose.", examples: ["Kumain siya at uminom ng tubig. (She ate and drank water)", "Gusto niyang pumunta pero wala siyang oras. (She wants to go but she has no time)", "Nag-aral siya nang mabuti kaya pumasa siya. (She studied well so she passed)", "Habang nagluluto siya, naglilinis ang asawa niya. (While she cooks, her spouse cleans)", "Bago siya umalis, nag-almusal muna siya. (Before she left, she had breakfast first)", "Nag-ipon siya upang makabili ng bahay. (She saved money in order to buy a house)"] }
  },
  { title: "Expressing Obligation: Kailangan, Dapat, and Dapat", intro: "Expressing obligation, necessity, and duty is important in both formal and informal Tagalog. This lesson covers the different ways to express what must, should, or needs to be done using modal expressions.",
    rule: { explanation: "Tagalog expresses obligation using several modal words: 'kailangan' (need/must — strong necessity), 'dapat' (should/ought to — moral obligation or recommendation), and 'kinakailangan' (required/necessary — formal). These modals are followed by the actor in genitive form and the verb in infinitive. 'Kailangan' expresses practical necessity, while 'dapat' implies moral or logical obligation.", examples: ["Kailangan niyang mag-aral para sa pagsusulit. (She needs to study for the exam)", "Dapat kang magpahinga kapag pagod ka. (You should rest when you are tired)", "Kinakailangan ang pasaporte para makapag-abroad. (A passport is required to go abroad)", "Kailangan nating umalis nang maaga. (We need to leave early)", "Dapat tayong tumulong sa mga nangangailangan. (We should help those in need)", "Hindi dapat magsinungaling ang mga bata. (Children should not lie)"] }
  },
  { title: "Reduplication Patterns in Tagalog", intro: "Reduplication — repeating part or all of a word — is a fundamental feature of Tagalog that serves many grammatical and semantic functions. This lesson explores the different types of reduplication and their meanings.",
    rule: { explanation: "Tagalog uses reduplication extensively for various purposes: (1) Full reduplication of adjectives intensifies or moderates meaning: 'dahan-dahan' (slowly/carefully from 'dahan'), 'isa-isa' (one by one). (2) Partial reduplication of verb roots marks ongoing or contemplated aspect: 'kumakain' (eating), 'kakain' (will eat). (3) Reduplication of adjective roots with 'nang' creates adverbs: 'mabilis nang mabilis' (faster and faster). (4) Some reduplicated forms create new meanings: 'araw-araw' (every day from 'araw'/day).", examples: ["Dahan-dahan siyang naglakad sa madilim na daan. (She walked slowly on the dark road)", "Isa-isa niyang binasa ang mga libro. (She read the books one by one)", "Araw-araw siyang nag-eehersisyo. (She exercises every day)", "Paminsan-minsan, pumupunta siya sa simbahan. (Once in a while, she goes to church)", "Unti-unti niyang natutunan ang Tagalog. (She is gradually learning Tagalog)", "Kaunti-kaunti lang ang natitira sa pagkain. (Only a little bit of food is left)"] }
  },
  { title: "Question Words and Interrogatives", intro: "Asking questions effectively is essential for communication. This lesson covers the full range of Tagalog question words (interrogatives) and how to construct various types of questions in natural Tagalog.",
    rule: { explanation: "Tagalog question words include: 'sino' (who), 'ano' (what), 'saan/nasaan' (where), 'kailan' (when), 'bakit' (why), 'paano' (how), 'ilan' (how many), 'magkano' (how much), 'alin' (which). Yes/no questions use the particle 'ba' placed after the first full word or phrase. Tag questions use 'di ba?' or 'hindi ba?' Question words typically appear at the beginning of the sentence.", examples: ["Sino ang gumawa nito? (Who made this?)", "Ano ang ginagawa mo? (What are you doing?)", "Saan ka pupunta bukas? (Where will you go tomorrow?)", "Kailan ang kaarawan mo? (When is your birthday?)", "Bakit hindi ka pumunta sa klase? (Why didn't you go to class?)", "Paano mo nalaman iyon? (How did you find that out?)"] }
  },
  { title: "Expressing Preferences with Gusto, Ayaw, and Mas Gusto", intro: "Expressing likes, dislikes, and preferences is fundamental to daily conversation. This lesson covers how to use 'gusto', 'ayaw', and 'mas gusto' to communicate your preferences naturally in Tagalog.",
    rule: { explanation: "Tagalog expresses preferences using: 'gusto' (like/want), 'ayaw' (dislike/don't want), and 'mas gusto' (prefer). The structure is: gusto/ayaw + genitive pronoun + verb/noun. 'Gusto ko' = I like/want, 'Ayaw niya' = she doesn't like/want. For preferences between two things, use 'mas gusto ko ang X kaysa sa Y' (I prefer X over Y). 'Nais' is a more formal synonym of 'gusto'.", examples: ["Gusto kong kumain ng sinigang. (I want to eat sinigang)", "Ayaw niyang pumunta sa party. (She doesn't want to go to the party)", "Mas gusto ko ang kape kaysa sa tsaa. (I prefer coffee over tea)", "Gusto mo bang sumama sa amin? (Do you want to come with us?)", "Ayaw nilang makinig sa payo ko. (They don't want to listen to my advice)", "Mas gusto niyang maglakad kaysa sumakay ng bus. (She prefers to walk rather than ride the bus)"] }
  },
  { title: "Directional Verbs: Punta, Alis, Dating, Uwi", intro: "Directional verbs describe movement from one place to another. This lesson covers the most common Tagalog directional verbs and their various aspect forms, which are essential for discussing travel and daily movement.",
    rule: { explanation: "Tagalog directional verbs describe movement and have distinct aspect forms. Key verbs: pumunta (to go) — pumunta/pumupunta/pupunta; umalis (to leave) — umalis/umaalis/aalis; dumating (to arrive) — dumating/dumarating/darating; umuwi (to go home) — umuwi/umuuwi/uuwi. These verbs use the -um- infix for actor focus. Directional markers: 'papunta sa' (going to), 'galing sa' (coming from), 'pauwi' (on the way home).", examples: ["Pumunta siya sa palengke kaninang umaga. (She went to the market this morning)", "Umaalis na ang bus, bilisan mo! (The bus is leaving, hurry up!)", "Darating siya sa Biyernes. (She will arrive on Friday)", "Umuuwi siya nang maaga tuwing Biyernes. (She goes home early every Friday)", "Papunta na kami sa restaurant. (We are on our way to the restaurant)", "Galing siya sa Cebu kahapon. (She came from Cebu yesterday)"] }
  },
  { title: "Polite Expressions and Honorifics", intro: "Filipino culture places great importance on respect and politeness, especially toward elders and authority figures. This lesson covers polite expressions, honorifics, and the use of 'po' and 'opo' in formal and respectful communication.",
    rule: { explanation: "Tagalog politeness is marked by several features: (1) 'Po' and 'opo' — particles added to sentences to show respect, especially to elders. 'Po' is inserted after the first word/phrase; 'opo' means 'yes' respectfully. (2) 'Mano po' — the gesture of pressing an elder's hand to one's forehead. (3) Honorific titles: 'Ginoo' (Mr.), 'Ginang' (Mrs.), 'Binibini' (Miss). (4) Using 'ho' as a less formal alternative to 'po'. These markers are essential in Filipino social interactions.", examples: ["Magandang umaga po. (Good morning, respectful form)", "Opo, naiintindihan ko po. (Yes, I understand — double respect marker)", "Kumain ka na po ba? (Have you eaten already? — respectful)", "Salamat po sa tulong ninyo. (Thank you for your help — respectful)", "Pasensya na po, nahuli po ako. (Sorry, I was late — respectful)", "Mano po, Lola. (Blessing please, Grandmother — traditional greeting)"] }
  },
  { title: "Expressing Time with Aspect and Temporal Markers", intro: "While Tagalog verbs use aspect rather than tense, temporal markers and time expressions work together with verb aspects to precisely locate actions in time. This lesson covers how to combine aspects with time markers for clear temporal expression.",
    rule: { explanation: "Tagalog combines verb aspects with temporal markers to express time precisely. Key temporal markers: 'na' (already/now), 'pa' (still/yet), 'na lang' (just/only now), 'pa rin' (still), 'hindi pa' (not yet), 'hindi na' (no longer). Time words: 'kanina' (earlier today), 'kahapon' (yesterday), 'kagabi' (last night), 'bukas' (tomorrow), 'mamaya' (later), 'ngayon' (now). These markers combine with aspects to create precise temporal meanings.", examples: ["Kumain na siya. (She already ate — completed + na)", "Kumakain pa siya. (She is still eating — ongoing + pa)", "Hindi pa siya kumakain. (She has not eaten yet — hindi pa + ongoing)", "Hindi na siya kumakain doon. (She no longer eats there — hindi na)", "Kakain pa rin siya mamaya. (She will still eat later — contemplated + pa rin)", "Kakarating lang niya. (She just arrived — completed + lang)"] }
  },
  { title: "Noun Phrases and Markers: Ang, Ng, Sa", intro: "The case markers ang, ng, and sa are the backbone of Tagalog sentence structure. Understanding how these markers work is essential for constructing grammatically correct sentences and understanding the roles of nouns in a sentence.",
    rule: { explanation: "Tagalog uses three main case markers: 'ang' (topic/nominative — marks the focus of the sentence), 'ng' (genitive — marks the actor in passive sentences, possessor, or direct object in active sentences), and 'sa' (oblique/locative — marks location, direction, or indirect object). For personal names: 'si' replaces 'ang', 'ni' replaces 'ng', 'kay' replaces 'sa'. For plural personal names: 'sina', 'nina', 'kina'. Understanding these markers is key to Tagalog grammar.", examples: ["Ang bata ay kumakain ng mansanas. (The child is eating an apple — ang=topic, ng=object)", "Binili ni Maria ang libro sa tindahan. (Maria bought the book at the store — ni=actor, ang=focus, sa=location)", "Ibinigay ng nanay ang regalo kay Juan. (Mother gave the gift to Juan — ng=actor, ang=focus, kay=recipient)", "Ang bahay ni Pedro ay malaki. (Pedro's house is big — ni=possessor)", "Pumunta sina Maria at Juan sa palengke. (Maria and Juan went to the market — sina=plural names)", "Ang mga libro ng mga estudyante ay nasa mesa. (The students' books are on the table)"] }
  },
  { title: "Adverbs of Manner and Frequency", intro: "Adverbs add important detail to verbs, describing how, when, and how often actions occur. This lesson covers Tagalog adverbs of manner and frequency that will help you describe actions more precisely and naturally.",
    rule: { explanation: "Tagalog adverbs of manner are often formed by reduplication or using 'nang' + adjective: 'nang mabilis' (quickly), 'nang dahan-dahan' (slowly/carefully). Frequency adverbs include: 'palagi/lagi' (always), 'madalas' (often), 'paminsan-minsan' (sometimes), 'bihira' (rarely), 'hindi kailanman' (never). Adverbs typically follow the verb or appear at the beginning/end of the sentence. 'Nang' (with tilde: nang) links the adverb to the verb.", examples: ["Mabilis siyang tumakbo papunta sa eskwela. (She ran quickly to school)", "Dahan-dahan niyang binuksan ang pinto. (She slowly opened the door)", "Palagi siyang nagtratrabaho nang maaga. (She always works early)", "Madalas siyang kumakain sa labas. (She often eats out)", "Paminsan-minsan, pumupunta siya sa sinehan. (Sometimes, she goes to the cinema)", "Bihira siyang mag-absent sa klase. (She rarely absents from class)"] }
  },
  { title: "Reciprocal and Social Verbs with Mag-...-An", intro: "Reciprocal verbs describe actions done to each other or together. The mag-...-an pattern is used extensively in Tagalog to express mutual actions, social interactions, and shared experiences between people.",
    rule: { explanation: "The mag-...-an verb pattern in Tagalog expresses reciprocal or mutual actions — things people do to or with each other. Formation: mag- + root + -an. Completed: nag-...-an; Ongoing: nag-...-an with reduplication; Contemplated: mag-...-an with reduplication. Examples: 'mag-usap' → 'mag-usapan' (to talk to each other), 'magtulungan' (to help each other). This pattern is very common in describing social interactions and relationships.", examples: ["Nag-usapan sila tungkol sa problema. (They talked to each other about the problem)", "Nagtutulungan sila sa trabaho. (They help each other at work)", "Magkikita sila sa restaurant mamaya. (They will meet each other at the restaurant later)", "Nagmamahalan ang mag-asawa. (The couple loves each other)", "Nag-aawayan ang magkapatid. (The siblings are quarreling with each other)", "Magkakasundo rin sila balang araw. (They will get along with each other someday)"] }
  },
  { title: "Expressing Possibility with Baka and Siguro", intro: "Expressing possibility, probability, and uncertainty is important for nuanced communication. This lesson covers how to use 'baka', 'siguro', 'marahil', and other markers to express different degrees of certainty in Tagalog.",
    rule: { explanation: "Tagalog expresses possibility and uncertainty using several markers: 'baka' (maybe/might — implies concern or warning), 'siguro' (probably/perhaps — moderate certainty), 'marahil' (perhaps — more formal), 'tiyak' (certainly/surely), 'imposible' (impossible). 'Baka' often carries a cautionary tone, while 'siguro' is more neutral. These words typically appear at the beginning of the sentence or before the verb.", examples: ["Baka umulan mamaya, magdala ka ng payong. (It might rain later, bring an umbrella)", "Siguro pupunta siya sa party. (She will probably go to the party)", "Marahil tama ang sinabi niya. (Perhaps what she said is correct)", "Tiyak na mananalo siya sa paligsahan. (She will certainly win the competition)", "Baka hindi siya makarating sa oras. (She might not arrive on time)", "Siguro nasa bahay na siya ngayon. (She is probably at home now)"] }
  }
];


// ============================================================
// B1-level Tagalog reading topics
// ============================================================
const readingTopics = [
  { title: "Reading: A Day at the Market", intro: "Read about a typical shopping experience at a Filipino wet market. Notice the vocabulary related to food, bargaining, and daily life. Pay attention to how aspect markers are used to describe the sequence of events." },
  { title: "Reading: My First Job Interview", intro: "Read about a young Filipino's experience preparing for and attending a job interview. Notice the workplace vocabulary and formal expressions used in professional settings in the Philippines." },
  { title: "Reading: A Trip to Baguio", intro: "Read about a family trip to Baguio City, the summer capital of the Philippines. Notice the travel vocabulary and descriptive language used to talk about places, weather, and activities." },
  { title: "Reading: The Neighborhood Fiesta", intro: "Read about a traditional Filipino fiesta celebration in a local barangay. Notice the cultural vocabulary and how community events bring people together in Filipino society." },
  { title: "Reading: Learning to Cook Adobo", intro: "Read about someone learning to cook the famous Filipino dish adobo from their grandmother. Notice the cooking vocabulary and the step-by-step instructions using sequential markers." },
  { title: "Reading: A Visit to the Doctor", intro: "Read about a patient's visit to a clinic in the Philippines. Notice the medical vocabulary and polite expressions used in healthcare settings, including the use of 'po' for respect." },
  { title: "Reading: Moving to a New City", intro: "Read about a young professional's experience moving from the province to Manila for work. Notice the vocabulary related to housing, transportation, and adjusting to city life." },
  { title: "Reading: The School Reunion", intro: "Read about a group of friends reuniting after many years apart. Notice how past and present aspects are used to contrast memories with current situations." },
  { title: "Reading: A Rainy Day Adventure", intro: "Read about unexpected events during a heavy rainstorm in Manila. Notice the weather vocabulary and how Filipinos cope with flooding and typhoon season challenges." },
  { title: "Reading: The Sari-Sari Store", intro: "Read about the role of the neighborhood sari-sari store in Filipino community life. Notice the business and commerce vocabulary and cultural significance of these small stores." },
  { title: "Reading: A Letter to My Teacher", intro: "Read a heartfelt letter from a former student to their favorite teacher. Notice the formal and respectful language used, including honorifics and expressions of gratitude." },
  { title: "Reading: Weekend at the Beach", intro: "Read about a group of friends spending a weekend at a beach resort in the Philippines. Notice the vocabulary related to leisure activities, nature, and social interactions." },
  { title: "Reading: The Jeepney Ride", intro: "Read about the unique experience of riding a jeepney through the streets of Manila. Notice the transportation vocabulary and cultural observations about this iconic Filipino vehicle." },
  { title: "Reading: Preparing for a Wedding", intro: "Read about the preparations for a traditional Filipino wedding. Notice the vocabulary related to ceremonies, family roles, and cultural traditions surrounding marriage in the Philippines." },
  { title: "Reading: My Grandmother's Garden", intro: "Read about a grandmother's garden and the traditional plants and herbs she grows. Notice the nature vocabulary and how gardening connects to Filipino folk medicine and cuisine." },
  { title: "Reading: The Basketball Tournament", intro: "Read about a barangay basketball tournament, the most popular community sporting event in the Philippines. Notice the sports vocabulary and community spirit described in the passage." },
  { title: "Reading: A Day in the Life of a Nurse", intro: "Read about the daily routine of a Filipino nurse working at a hospital. Notice the medical and workplace vocabulary and the important role nurses play in Philippine healthcare." },
  { title: "Reading: The Town Festival", intro: "Read about a colorful town festival celebrating the local patron saint. Notice the vocabulary related to celebrations, food, music, and community traditions in the Philippines." },
  { title: "Reading: Cooking with Lola", intro: "Read about a grandchild learning traditional Filipino recipes from their grandmother (Lola). Notice the cooking vocabulary and the cultural importance of passing down family recipes." },
  { title: "Reading: The New Student", intro: "Read about a transfer student's first day at a new school in the Philippines. Notice the education vocabulary and social dynamics described in the school setting." },
  { title: "Reading: A Visit to Intramuros", intro: "Read about a historical tour of Intramuros, the walled city in Manila built during the Spanish colonial period. Notice the historical vocabulary and cultural heritage descriptions." },
  { title: "Reading: The Fishing Village", intro: "Read about daily life in a small fishing village in the Visayas region. Notice the vocabulary related to fishing, the sea, and rural Filipino community life." }
];


// ============================================================
// B1-level Tagalog conversation topics
// ============================================================
const convTopics = [
  { title: "Conversation: Making Plans with Friends", intro: "Practice conversational Tagalog for making plans and arrangements with friends. This lesson covers common expressions for suggesting activities, agreeing, declining politely, and setting meeting times." },
  { title: "Conversation: At the Restaurant", intro: "Practice ordering food and interacting with restaurant staff in Tagalog. This lesson covers common phrases for reading menus, making requests, asking about dishes, and paying the bill." },
  { title: "Conversation: Asking for Directions", intro: "Practice asking for and giving directions in Tagalog. This lesson covers essential phrases for navigating streets, using landmarks, and understanding directional instructions in Filipino cities." },
  { title: "Conversation: At the Doctor's Office", intro: "Practice describing symptoms and communicating with healthcare professionals in Tagalog. This lesson covers medical vocabulary and polite expressions used during doctor visits in the Philippines." },
  { title: "Conversation: Job Interview Basics", intro: "Practice common questions and responses for job interviews in Tagalog. This lesson covers professional vocabulary, self-introduction, and discussing qualifications in a Filipino workplace context." },
  { title: "Conversation: Shopping at the Mall", intro: "Practice conversational Tagalog for shopping at malls and stores. This lesson covers asking about prices, sizes, colors, trying on clothes, and making purchases in Filipino retail settings." },
  { title: "Conversation: Talking About Family", intro: "Practice discussing family members, relationships, and family events in Tagalog. This lesson covers vocabulary for describing family dynamics and sharing personal stories about loved ones." },
  { title: "Conversation: Making a Phone Call", intro: "Practice making and receiving phone calls in Tagalog. This lesson covers common telephone expressions, leaving messages, and handling both formal and informal phone conversations." },
  { title: "Conversation: At the Bank", intro: "Practice banking transactions and financial conversations in Tagalog. This lesson covers vocabulary for opening accounts, making deposits, withdrawals, and asking about banking services." },
  { title: "Conversation: Discussing the Weather", intro: "Practice talking about weather conditions and forecasts in Tagalog. This lesson covers weather vocabulary, seasonal expressions, and how weather affects daily plans in the Philippines." },
  { title: "Conversation: Visiting a Friend's House", intro: "Practice conversational Tagalog for visiting someone's home. This lesson covers greetings, offering and accepting hospitality, complimenting the home, and polite conversation as a guest." },
  { title: "Conversation: At the Post Office", intro: "Practice sending mail and packages at the post office in Tagalog. This lesson covers vocabulary for postal services, addressing letters, and asking about delivery options." },
  { title: "Conversation: Talking About Hobbies", intro: "Practice discussing hobbies, interests, and leisure activities in Tagalog. This lesson covers vocabulary for common Filipino pastimes and how to ask about and share personal interests." },
  { title: "Conversation: Renting an Apartment", intro: "Practice conversational Tagalog for finding and renting housing. This lesson covers vocabulary for describing apartments, asking about amenities, discussing lease terms, and negotiating rent." },
  { title: "Conversation: At the Airport", intro: "Practice navigating airport procedures and conversations in Tagalog. This lesson covers check-in, security, boarding, and arrival vocabulary commonly used in Philippine airports." },
  { title: "Conversation: Discussing News and Current Events", intro: "Practice discussing news stories and current events in Tagalog. This lesson covers media vocabulary, expressing opinions, and engaging in informed discussions about topics affecting the Philippines." },
  { title: "Conversation: Making Complaints Politely", intro: "Practice making complaints and resolving issues politely in Tagalog. This lesson covers diplomatic language for expressing dissatisfaction while maintaining the respectful tone valued in Filipino culture." },
  { title: "Conversation: Planning a Birthday Party", intro: "Practice planning celebrations and events in Tagalog. This lesson covers vocabulary for party planning, sending invitations, discussing food and decorations, and coordinating with others." },
  { title: "Conversation: At the Pharmacy", intro: "Practice buying medicine and asking for health advice at a Filipino pharmacy. This lesson covers pharmaceutical vocabulary, describing symptoms, and understanding dosage instructions." },
  { title: "Conversation: Talking About School and Studies", intro: "Practice discussing academic life, courses, and educational goals in Tagalog. This lesson covers vocabulary for school subjects, grades, study habits, and future academic plans." },
  { title: "Conversation: Negotiating and Bargaining", intro: "Practice the art of bargaining and negotiation in Tagalog, a common practice in Philippine markets. This lesson covers phrases for asking prices, making offers, and reaching agreements." },
  { title: "Conversation: Discussing Travel Plans", intro: "Practice planning trips and discussing travel experiences in Tagalog. This lesson covers vocabulary for booking accommodations, choosing destinations, and sharing travel stories about the Philippines." }
];


// ============================================================
// Exercise templates for each type and topic category
// ============================================================

// Helper to pad number
function pad(n) { return String(n).padStart(3, '0'); }
function padEx(n) { return String(n).padStart(2, '0'); }

// B1-level Tagalog sentence pairs for exercises
const b1Sentences = [
  { tag: "Nagtatrabaho siya sa isang malaking kumpanya sa Makati.", eng: "She works at a big company in Makati.", expl: "'Nagtatrabaho' is the ongoing aspect of 'magtrabaho' (to work). 'Malaking kumpanya' means big company. 'Sa Makati' indicates location." },
  { tag: "Bumili siya ng bagong laptop para sa kanyang trabaho.", eng: "She bought a new laptop for her work.", expl: "'Bumili' is the completed aspect of 'bumili' (to buy). 'Bagong laptop' means new laptop. 'Para sa' means for." },
  { tag: "Nagluluto siya ng sinigang para sa hapunan.", eng: "She is cooking sinigang for dinner.", expl: "'Nagluluto' is the ongoing aspect of 'magluto' (to cook). 'Sinigang' is a sour soup dish. 'Hapunan' means dinner." },
  { tag: "Pupunta siya sa palengke bukas ng umaga.", eng: "She will go to the market tomorrow morning.", expl: "'Pupunta' is the contemplated aspect of 'pumunta' (to go). 'Palengke' means market. 'Bukas ng umaga' means tomorrow morning." },
  { tag: "Nag-aaral siya ng Tagalog sa isang language school.", eng: "She is studying Tagalog at a language school.", expl: "'Nag-aaral' is the ongoing aspect of 'mag-aral' (to study). The reduplication of 'a' in 'aral' marks the ongoing aspect." },
];


// ============================================================
// Massive exercise bank for B1 Tagalog
// ============================================================

// Multiple choice questions bank
const mcBank = [
  { prompt: "What does 'nagagalit' mean?", options: ["Happy","Angry","Sad","Tired"], correct: "Angry", expl: "'Nagagalit' means angry or getting angry, from root 'galit'. The nag- prefix with reduplication shows ongoing state." },
  { prompt: "Which sentence is in the completed aspect?", options: ["Kumakain siya.","Kakain siya.","Kumain siya.","Kinakain niya."], correct: "Kumain siya.", expl: "'Kumain' is the completed aspect of 'kumain' (to eat). No reduplication indicates the action is finished." },
  { prompt: "What does 'palengke' mean?", options: ["School","Market","Hospital","Church"], correct: "Market", expl: "'Palengke' comes from Spanish 'palenque' and means market. It refers to the traditional wet market in the Philippines." },
  { prompt: "How do you say 'I am happy' in Tagalog?", options: ["Malungkot ako.","Masaya ako.","Nagagalit ako.","Natatakot ako."], correct: "Masaya ako.", expl: "'Masaya' means happy. 'Malungkot' means sad, 'nagagalit' means angry, 'natatakot' means scared." },
  { prompt: "What is the contemplated aspect of 'magluto'?", options: ["Nagluto","Nagluluto","Magluluto","Niluto"], correct: "Magluluto", expl: "'Magluluto' is the contemplated aspect showing future action. Completed: nagluto, Ongoing: nagluluto." },
  { prompt: "What does 'kaibigan' mean?", options: ["Family","Neighbor","Friend","Teacher"], correct: "Friend", expl: "'Kaibigan' means friend. 'Pamilya' is family, 'kapitbahay' is neighbor, 'guro' is teacher." },
  { prompt: "Which word means 'because'?", options: ["Pero","Dahil","Kaya","Habang"], correct: "Dahil", expl: "'Dahil' means because. 'Pero' means but, 'kaya' means so/therefore, 'habang' means while." },
  { prompt: "What does 'kailangan' express?", options: ["Want","Ability","Necessity","Permission"], correct: "Necessity", expl: "'Kailangan' expresses necessity or need, similar to English 'must' or 'need to'. 'Gusto' expresses want." },
  { prompt: "How do you say 'good morning' respectfully?", options: ["Magandang umaga.","Magandang umaga po.","Umaga na.","Maganda ang umaga."], correct: "Magandang umaga po.", expl: "Adding 'po' makes the greeting respectful. 'Po' is used when speaking to elders or people of authority." },
  { prompt: "What does 'masarap' mean?", options: ["Beautiful","Expensive","Delicious","Big"], correct: "Delicious", expl: "'Masarap' means delicious or tasty. 'Maganda' means beautiful, 'mahal' means expensive, 'malaki' means big." },
  { prompt: "What is the meaning of 'bahay'?", options: ["Car","House","Tree","Road"], correct: "House", expl: "'Bahay' is the basic Tagalog word for house or home. It is one of the most fundamental vocabulary words." },
  { prompt: "Which word is a linker in Tagalog?", options: ["Ang","Na","Ng","Sa"], correct: "Na", expl: "'Na' is a linker connecting modifiers to nouns. 'Ang', 'ng', and 'sa' are case markers, not linkers." },
  { prompt: "What does 'baka' express?", options: ["Certainty","Possibility","Obligation","Desire"], correct: "Possibility", expl: "'Baka' expresses possibility or uncertainty, similar to 'maybe' or 'might' in English, often with a cautionary tone." },
  { prompt: "How do you say 'thank you' in Tagalog?", options: ["Salamat","Pasensya","Paalam","Kumusta"], correct: "Salamat", expl: "'Salamat' means thank you. 'Pasensya' means sorry/patience, 'paalam' means goodbye, 'kumusta' means how are you." },
  { prompt: "What does 'malungkot' mean?", options: ["Angry","Happy","Sad","Scared"], correct: "Sad", expl: "'Malungkot' means sad. From root 'lungkot' (sadness). 'Masaya' means happy, 'nagagalit' means angry." },
  { prompt: "Which is the ongoing aspect of 'sumulat'?", options: ["Sumulat","Sumusulat","Susulat","Sinulat"], correct: "Sumusulat", expl: "'Sumusulat' is the ongoing aspect with -um- infix and reduplication. Completed: sumulat, Contemplated: susulat." },
  { prompt: "What does 'ospital' mean?", options: ["Office","School","Hospital","Market"], correct: "Hospital", expl: "'Ospital' comes from Spanish 'hospital'. 'Opisina' is office, 'eskwela' is school, 'palengke' is market." },
  { prompt: "What is 'araw-araw' in English?", options: ["Sometimes","Never","Every day","Once a week"], correct: "Every day", expl: "'Araw-araw' means every day, formed by reduplicating 'araw' (day). This is a common frequency adverb." },
  { prompt: "What does 'pinakamalapit' mean?", options: ["Farthest","Nearest","Biggest","Smallest"], correct: "Nearest", expl: "'Pinakamalapit' is the superlative of 'malapit' (near). 'Pinaka-' is the superlative prefix in Tagalog." },
  { prompt: "Which word means 'always'?", options: ["Minsan","Palagi","Bihira","Kailanman"], correct: "Palagi", expl: "'Palagi' means always. 'Minsan' means sometimes, 'bihira' means rarely, 'kailanman' means ever/never." },
];


// Fill in blank questions bank
const fibBank = [
  { prompt: "Complete: 'Ang kanyang _____ ay masaya.' (Her feeling is happy.)", correct: "pakiramdam", expl: "'Pakiramdam' means feeling or sensation. 'Ang kanyang pakiramdam' means her feeling. Root word is 'ramdam' (to feel)." },
  { prompt: "Complete: '_____ siya sa kanyang mga kaibigan.' (She misses her friends.)", correct: "Namimiss", expl: "'Namimiss' is the ongoing aspect of 'i-miss' (to miss someone). Uses English loanword with Tagalog ongoing aspect form." },
  { prompt: "Complete: 'Bumili siya ng _____ sa palengke.' (She bought vegetables at the market.)", correct: "gulay", expl: "'Gulay' means vegetables. The palengke (market) is where Filipinos typically buy fresh produce and other food items." },
  { prompt: "Complete: 'Kailangan niyang mag-_____ ng maaga.' (She needs to wake up early.)", correct: "gising", expl: "'Mag-gising' means to wake up. 'Maaga' means early. This is a common expression for daily routines." },
  { prompt: "Complete: 'Ang _____ niya ay nasa Quezon City.' (Her school is in Quezon City.)", correct: "paaralan", expl: "'Paaralan' means school, derived from 'aral' (lesson/study). Quezon City is the largest city in Metro Manila." },
  { prompt: "Complete: 'Naghahanap siya ng _____ na apartment.' (She is looking for a cheap apartment.)", correct: "murang", expl: "'Murang' is the linker form of 'mura' (cheap/affordable). 'Naghahanap' is ongoing aspect of 'maghanap' (to look for)." },
  { prompt: "Complete: 'Pumunta siya sa _____ para bumili ng gamot.' (She went to the pharmacy to buy medicine.)", correct: "botika", expl: "'Botika' means pharmacy or drugstore, from Spanish 'botica'. 'Gamot' means medicine. 'Para bumili' means in order to buy." },
  { prompt: "Complete: 'Ang _____ ng jeepney ay labinlimang piso.' (The jeepney fare is fifteen pesos.)", correct: "pamasahe", expl: "'Pamasahe' means fare or transportation cost. 'Labinlimang piso' means fifteen pesos. Jeepney fares are regulated." },
  { prompt: "Complete: 'Nag-_____ siya ng liham sa kanyang magulang.' (She wrote a letter to her parents.)", correct: "sulat", expl: "'Nag-sulat' (nagsulat) means wrote. 'Liham' means letter. 'Magulang' means parents. 'Sa kanyang' means to her." },
  { prompt: "Complete: 'May _____ sa labas, magdala ka ng payong.' (It is raining outside, bring an umbrella.)", correct: "ulan", expl: "'Ulan' means rain. 'May ulan' means there is rain/it is raining. 'Payong' means umbrella. 'Sa labas' means outside." },
  { prompt: "Complete: 'Ang kanyang _____ ay malapit sa simbahan.' (Her house is near the church.)", correct: "bahay", expl: "'Bahay' means house. 'Malapit sa' means near. 'Simbahan' means church. This describes a location relationship." },
  { prompt: "Complete: 'Nag-_____ siya ng Tagalog sa language school.' (She studied Tagalog at a language school.)", correct: "aral", expl: "'Nag-aral' means studied (completed aspect of mag-aral). 'Language school' is used as a loanword in Filipino." },
  { prompt: "Complete: 'Masarap ang _____ ng nanay ko.' (My mother's cooking is delicious.)", correct: "luto", expl: "'Luto' means cooking or cooked food. 'Masarap' means delicious. 'Nanay ko' means my mother." },
  { prompt: "Complete: 'Pumasa siya sa _____ dahil nag-aral siya nang mabuti.' (She passed the exam because she studied well.)", correct: "pagsusulit", expl: "'Pagsusulit' means exam or test. 'Pumasa' means passed. 'Nang mabuti' means well/properly." },
  { prompt: "Complete: 'Ang _____ niya ay doktor sa ospital.' (Her father is a doctor at the hospital.)", correct: "tatay", expl: "'Tatay' means father (informal). 'Doktor' means doctor. 'Sa ospital' means at the hospital." },
  { prompt: "Complete: 'Nagdadala siya ng _____ tuwing umuulan.' (She brings an umbrella whenever it rains.)", correct: "payong", expl: "'Payong' means umbrella. 'Nagdadala' is ongoing aspect of 'magdala' (to bring). 'Tuwing umuulan' means whenever it rains." },
  { prompt: "Complete: 'Bumaba siya sa _____ ng bus.' (She got off at the bus stop.)", correct: "hintayan", expl: "'Hintayan' means stop or waiting area. 'Bumaba' means got off/descended. 'Ng bus' specifies the bus stop." },
  { prompt: "Complete: 'Ang _____ niya ay nasa bangko.' (Her savings are in the bank.)", correct: "ipon", expl: "'Ipon' means savings. 'Nasa bangko' means in the bank. 'Mag-ipon' means to save money." },
  { prompt: "Complete: 'Kailangan niyang pumirma ng _____ bago magsimula.' (She needs to sign a contract before starting.)", correct: "kontrata", expl: "'Kontrata' means contract, from Spanish 'contrato'. 'Pumirma' means to sign. 'Bago magsimula' means before starting." },
  { prompt: "Complete: 'Ang _____ ng Pilipinas ay tropical.' (The climate of the Philippines is tropical.)", correct: "klima", expl: "'Klima' means climate, from Spanish 'clima'. The Philippines has a tropical maritime climate with wet and dry seasons." },
];


// Translation questions bank
const transBank = [
  { prompt: "Translate to English: 'Masaya siya dahil pumasa siya sa pagsusulit.'", correct: "She is happy because she passed the exam.", expl: "'Masaya' means happy. 'Dahil' means because. 'Pumasa' is completed aspect of 'pumasa' (to pass). 'Pagsusulit' means exam." },
  { prompt: "Translate to English: 'Naghahanap siya ng bagong trabaho sa Maynila.'", correct: "She is looking for a new job in Manila.", expl: "'Naghahanap' is ongoing aspect of 'maghanap' (to look for). 'Bagong trabaho' means new job. 'Sa Maynila' means in Manila." },
  { prompt: "Translate to English: 'Kailangan niyang bumili ng gamot sa botika.'", correct: "She needs to buy medicine at the pharmacy.", expl: "'Kailangan' means need. 'Bumili' means to buy. 'Gamot' means medicine. 'Botika' means pharmacy." },
  { prompt: "Translate to English: 'Nagluluto siya ng adobo para sa kanyang pamilya.'", correct: "She is cooking adobo for her family.", expl: "'Nagluluto' is ongoing aspect of 'magluto' (to cook). 'Adobo' is a popular Filipino dish. 'Para sa kanyang pamilya' means for her family." },
  { prompt: "Translate to English: 'Pumunta siya sa palengke para bumili ng isda.'", correct: "She went to the market to buy fish.", expl: "'Pumunta' is completed aspect of 'pumunta' (to go). 'Palengke' means market. 'Para bumili' means to buy. 'Isda' means fish." },
  { prompt: "Translate to English: 'Gusto niyang maglakbay sa buong Pilipinas.'", correct: "She wants to travel all over the Philippines.", expl: "'Gusto niyang' means she wants to. 'Maglakbay' means to travel. 'Sa buong Pilipinas' means all over the Philippines." },
  { prompt: "Translate to English: 'Hindi siya makatulog dahil sa ingay sa labas.'", correct: "She cannot sleep because of the noise outside.", expl: "'Hindi makatulog' means cannot sleep. 'Dahil sa' means because of. 'Ingay' means noise. 'Sa labas' means outside." },
  { prompt: "Translate to English: 'Nag-aaral siya ng Tagalog tuwing gabi.'", correct: "She studies Tagalog every night.", expl: "'Nag-aaral' is ongoing/habitual aspect of 'mag-aral' (to study). 'Tuwing gabi' means every night." },
  { prompt: "Translate to English: 'Sumakay siya ng tricycle papunta sa eskwela.'", correct: "She rode a tricycle going to school.", expl: "'Sumakay' is completed aspect of 'sumakay' (to ride). 'Tricycle' is a common Philippine transport. 'Papunta sa' means going to." },
  { prompt: "Translate to English: 'Nagbabasa siya ng pahayagan tuwing umaga.'", correct: "She reads the newspaper every morning.", expl: "'Nagbabasa' is ongoing aspect of 'magbasa' (to read). 'Pahayagan' means newspaper. 'Tuwing umaga' means every morning." },
  { prompt: "Translate to English: 'Matagal na siyang nakatira sa Maynila.'", correct: "She has been living in Manila for a long time.", expl: "'Matagal na' means for a long time already. 'Nakatira' means living/residing. 'Sa Maynila' means in Manila." },
  { prompt: "Translate to English: 'Nagpadala siya ng pera sa kanyang pamilya sa probinsya.'", correct: "She sent money to her family in the province.", expl: "'Nagpadala' is completed aspect of 'magpadala' (to send). 'Pera' means money. 'Sa probinsya' means in the province." },
  { prompt: "Translate to English: 'Bumisita siya sa kanyang lola noong Linggo.'", correct: "She visited her grandmother last Sunday.", expl: "'Bumisita' is completed aspect of 'bumisita' (to visit). 'Lola' means grandmother. 'Noong Linggo' means last Sunday." },
  { prompt: "Translate to English: 'Naglalaro ang mga bata sa parke tuwing hapon.'", correct: "The children play at the park every afternoon.", expl: "'Naglalaro' is ongoing aspect of 'maglaro' (to play). 'Mga bata' means children. 'Tuwing hapon' means every afternoon." },
  { prompt: "Translate to English: 'Kailangan nating mag-ipon ng pera para sa kinabukasan.'", correct: "We need to save money for the future.", expl: "'Kailangan nating' means we need to. 'Mag-ipon' means to save. 'Pera' means money. 'Kinabukasan' means future." },
  { prompt: "Translate to English: 'Nagtatrabaho siya bilang guro sa isang pampublikong paaralan.'", correct: "She works as a teacher at a public school.", expl: "'Nagtatrabaho bilang' means works as. 'Guro' means teacher. 'Pampublikong paaralan' means public school." },
  { prompt: "Translate to English: 'Mas gusto niya ang kape kaysa sa tsaa.'", correct: "She prefers coffee over tea.", expl: "'Mas gusto' means prefers. 'Kape' means coffee. 'Kaysa sa' means over/compared to. 'Tsaa' means tea." },
  { prompt: "Translate to English: 'Dumating siya nang maaga sa opisina kaninang umaga.'", correct: "She arrived early at the office this morning.", expl: "'Dumating' is completed aspect of 'dumating' (to arrive). 'Nang maaga' means early. 'Kaninang umaga' means this morning." },
  { prompt: "Translate to English: 'Nagpapagawa siya ng bahay sa kanyang lupa.'", correct: "She is having a house built on her land.", expl: "'Nagpapagawa' is ongoing causative form meaning having something made/built. 'Bahay' means house. 'Lupa' means land." },
  { prompt: "Translate to English: 'Bihira siyang kumain sa labas dahil nagluluto siya sa bahay.'", correct: "She rarely eats out because she cooks at home.", expl: "'Bihira' means rarely. 'Kumain sa labas' means eat out. 'Nagluluto sa bahay' means cooks at home." },
];


// Sentence reorder questions bank
const reorderBank = [
  { prompt: "Arrange to say: 'She is cooking dinner for her family.'", options: ["para","Nagluluto","pamilya","siya","hapunan","sa","ng","kanyang"], correct: ["Nagluluto","siya","ng","hapunan","para","sa","kanyang","pamilya"], expl: "'Nagluluto siya ng hapunan para sa kanyang pamilya' — ongoing aspect of 'magluto'. 'Para sa' means for." },
  { prompt: "Arrange to say: 'The children are playing in the park.'", options: ["mga","sa","Naglalaro","bata","parke","ang"], correct: ["Naglalaro","ang","mga","bata","sa","parke"], expl: "'Naglalaro ang mga bata sa parke' — 'naglalaro' is ongoing aspect of 'maglaro' (to play). 'Mga bata' means children." },
  { prompt: "Arrange to say: 'She will go to the market tomorrow.'", options: ["sa","bukas","Pupunta","palengke","siya"], correct: ["Pupunta","siya","sa","palengke","bukas"], expl: "'Pupunta siya sa palengke bukas' — 'pupunta' is contemplated aspect of 'pumunta' (to go). 'Bukas' means tomorrow." },
  { prompt: "Arrange to say: 'He studied well for the exam.'", options: ["nang","pagsusulit","Nag-aral","para","mabuti","sa","siya"], correct: ["Nag-aral","siya","nang","mabuti","para","sa","pagsusulit"], expl: "'Nag-aral siya nang mabuti para sa pagsusulit' — 'nag-aral' is completed aspect. 'Nang mabuti' means well." },
  { prompt: "Arrange to say: 'I need to buy medicine at the pharmacy.'", options: ["sa","ng","Kailangan","gamot","bumili","ko","botika"], correct: ["Kailangan","kong","bumili","ng","gamot","sa","botika"], expl: "'Kailangan kong bumili ng gamot sa botika' — 'kailangan' means need. 'Botika' means pharmacy." },
  { prompt: "Arrange to say: 'She reads the newspaper every morning.'", options: ["tuwing","Nagbabasa","pahayagan","ng","umaga","siya"], correct: ["Nagbabasa","siya","ng","pahayagan","tuwing","umaga"], expl: "'Nagbabasa siya ng pahayagan tuwing umaga' — 'nagbabasa' is ongoing aspect of 'magbasa' (to read)." },
  { prompt: "Arrange to say: 'They helped each other with the project.'", options: ["sa","Nagtulungan","proyekto","sila"], correct: ["Nagtulungan","sila","sa","proyekto"], expl: "'Nagtulungan sila sa proyekto' — 'nagtulungan' is reciprocal completed form of 'magtulungan' (to help each other)." },
  { prompt: "Arrange to say: 'She prefers coffee over tea.'", options: ["kaysa","gusto","sa","Mas","kape","niya","tsaa","ang"], correct: ["Mas","gusto","niya","ang","kape","kaysa","sa","tsaa"], expl: "'Mas gusto niya ang kape kaysa sa tsaa' — 'mas gusto' means prefers. 'Kaysa sa' means over/than." },
  { prompt: "Arrange to say: 'The doctor said she needs to rest.'", options: ["na","ng","Sinabi","magpahinga","kailangan","doktor","siyang"], correct: ["Sinabi","ng","doktor","na","kailangan","siyang","magpahinga"], expl: "'Sinabi ng doktor na kailangan siyang magpahinga' — 'sinabi' is completed aspect of 'sabihin' (to say)." },
  { prompt: "Arrange to say: 'We will meet at the restaurant later.'", options: ["sa","Magkikita","mamaya","restaurant","tayo"], correct: ["Magkikita","tayo","sa","restaurant","mamaya"], expl: "'Magkikita tayo sa restaurant mamaya' — 'magkikita' is contemplated reciprocal form. 'Mamaya' means later." },
  { prompt: "Arrange to say: 'She sent money to her family in the province.'", options: ["sa","ng","Nagpadala","pamilya","pera","niya","probinsya","kanyang","sa"], correct: ["Nagpadala","siya","ng","pera","sa","kanyang","pamilya","sa","probinsya"], expl: "'Nagpadala siya ng pera sa kanyang pamilya sa probinsya' — 'nagpadala' is completed causative form." },
  { prompt: "Arrange to say: 'It might rain later, bring an umbrella.'", options: ["payong","mamaya","magdala","Baka","ka","umulan","ng"], correct: ["Baka","umulan","mamaya","magdala","ka","ng","payong"], expl: "'Baka umulan mamaya, magdala ka ng payong' — 'baka' expresses possibility. 'Payong' means umbrella." },
  { prompt: "Arrange to say: 'She walks to the office every day.'", options: ["araw-araw","sa","Naglalakad","opisina","siya","papunta"], correct: ["Naglalakad","siya","papunta","sa","opisina","araw-araw"], expl: "'Naglalakad siya papunta sa opisina araw-araw' — 'naglalakad' is ongoing aspect. 'Araw-araw' means every day." },
  { prompt: "Arrange to say: 'She was able to buy a new phone.'", options: ["bagong","Nakabili","cellphone","ng","siya"], correct: ["Nakabili","siya","ng","bagong","cellphone"], expl: "'Nakabili siya ng bagong cellphone' — 'nakabili' is completed ability form of 'bumili' (to buy)." },
  { prompt: "Arrange to say: 'The house near the church is big.'", options: ["sa","Malaki","bahay","simbahan","malapit","ang"], correct: ["Malaki","ang","bahay","na","malapit","sa","simbahan"], expl: "'Malaki ang bahay na malapit sa simbahan' — 'malaki' means big. 'Malapit sa' means near." },
  { prompt: "Arrange to say: 'She always arrives early at work.'", options: ["nang","Palaging","sa","siya","trabaho","maaga","dumarating"], correct: ["Palaging","dumarating","siya","nang","maaga","sa","trabaho"], expl: "'Palaging dumarating siya nang maaga sa trabaho' — 'palagi' means always. 'Dumarating' is ongoing aspect." },
  { prompt: "Arrange to say: 'He should rest because he is sick.'", options: ["dahil","Dapat","may","magpahinga","sakit","siya","siya"], correct: ["Dapat","siyang","magpahinga","dahil","may","sakit","siya"], expl: "'Dapat siyang magpahinga dahil may sakit siya' — 'dapat' means should. 'May sakit' means sick." },
  { prompt: "Arrange to say: 'She is as tall as her mother.'", options: ["niya","Kasintangkad","ang","ina"], correct: ["Kasintangkad","niya","ang","kanyang","ina"], expl: "'Kasintangkad niya ang kanyang ina' — 'kasintangkad' means as tall as. Uses 'kasin-' equality prefix." },
  { prompt: "Arrange to say: 'Before she left, she ate breakfast.'", options: ["nag-almusal","siya","Bago","umalis","muna","siya"], correct: ["Bago","siya","umalis","nag-almusal","muna","siya"], expl: "'Bago siya umalis, nag-almusal muna siya' — 'bago' means before. 'Muna' means first." },
  { prompt: "Arrange to say: 'She has been living here for five years.'", options: ["na","Nakatira","dito","siya","limang","taon","nang"], correct: ["Nakatira","na","siya","dito","nang","limang","taon"], expl: "'Nakatira na siya dito nang limang taon' — 'nakatira' means living/residing. 'Nang limang taon' means for five years." },
];


// ============================================================
// Main generation logic
// ============================================================

let vocabIdx = 0, grammarIdx = 0, readingIdx = 0, convIdx = 0;

function generateExercises(seq, lessonType, count) {
  const exercises = [];
  const seqStr = pad(seq);
  // Ensure at least 2 distinct types and type-specific requirements
  // Pattern: mc, fib, trans, reorder, mc, fib, trans, reorder, mc, fib, ...
  // For grammar: ensure at least one fib or reorder
  // For vocabulary: ensure at least one translation
  const typePattern = [];
  if (lessonType === 'grammar') {
    // Start with fib to ensure grammar requirement
    typePattern.push('fill_in_blank', 'multiple_choice', 'translation', 'sentence_reorder');
  } else if (lessonType === 'vocabulary') {
    // Start with translation to ensure vocab requirement
    typePattern.push('translation', 'multiple_choice', 'fill_in_blank', 'sentence_reorder');
  } else {
    typePattern.push('multiple_choice', 'fill_in_blank', 'translation', 'sentence_reorder');
  }

  for (let i = 0; i < count; i++) {
    const exType = typePattern[i % 4];
    const exNum = padEx(i + 1);
    const id = `b1-${seqStr}-ex-${exNum}`;
    let ex;

    const bankIdx = (seq * 7 + i * 3) ; // deterministic but varied

    if (exType === 'multiple_choice') {
      const item = mcBank[bankIdx % mcBank.length];
      ex = { id, type: exType, prompt: item.prompt, options: item.options, correctAnswer: item.correct, explanation: item.expl };
    } else if (exType === 'fill_in_blank') {
      const item = fibBank[bankIdx % fibBank.length];
      ex = { id, type: exType, prompt: item.prompt, correctAnswer: item.correct, explanation: item.expl };
    } else if (exType === 'translation') {
      const item = transBank[bankIdx % transBank.length];
      ex = { id, type: exType, prompt: item.prompt, correctAnswer: item.correct, explanation: item.expl };
    } else {
      const item = reorderBank[bankIdx % reorderBank.length];
      ex = { id, type: exType, prompt: item.prompt, options: item.options, correctAnswer: item.correct, explanation: item.expl };
    }
    exercises.push(ex);
  }
  return exercises;
}


function generateLesson(seq, type) {
  const seqStr = pad(seq);
  const id = `b1-lesson-${seqStr}`;
  // Vary exercise count between 20-25
  const exCount = 20 + (seq % 6); // gives 20-25

  const lesson = {
    id,
    tier: "B1",
    sequence: seq,
    type,
    title: "",
    content: {
      introduction: "",
      exercises: []
    }
  };

  if (type === 'vocabulary') {
    const topic = vocabTopics[vocabIdx % vocabTopics.length];
    vocabIdx++;
    lesson.title = topic.title;
    lesson.content.introduction = topic.intro;
    lesson.content.vocabularyNotes = topic.words.map(w => ({
      word: w.word,
      note: w.note,
      relatedWords: w.related
    }));
    lesson.content.exercises = generateExercises(seq, type, exCount);
  } else if (type === 'grammar') {
    const topic = grammarTopics[grammarIdx % grammarTopics.length];
    grammarIdx++;
    lesson.title = topic.title;
    lesson.content.introduction = topic.intro;
    lesson.content.exercises = generateExercises(seq, type, exCount);
    lesson.grammarRule = {
      explanation: topic.rule.explanation,
      examples: topic.rule.examples
    };
  } else if (type === 'reading') {
    const topic = readingTopics[readingIdx % readingTopics.length];
    readingIdx++;
    lesson.title = topic.title;
    lesson.content.introduction = topic.intro;
    lesson.content.exercises = generateExercises(seq, type, exCount);
  } else { // conversation
    const topic = convTopics[convIdx % convTopics.length];
    convIdx++;
    lesson.title = topic.title;
    lesson.content.introduction = topic.intro;
    lesson.content.exercises = generateExercises(seq, type, exCount);
  }

  return lesson;
}

// Generate all 90 lessons
for (let seq = 11; seq <= 100; seq++) {
  const typeIdx = (seq - 11) % 4;
  const type = types[typeIdx];
  const lesson = generateLesson(seq, type);
  const filename = `lesson-${pad(seq)}.json`;
  const filepath = path.join(OUT_DIR, filename);
  fs.writeFileSync(filepath, JSON.stringify(lesson, null, 2) + '\n');
  console.log(`Created ${filename} (${type})`);
}

console.log('\nDone! Created 90 B1 lesson files.');
