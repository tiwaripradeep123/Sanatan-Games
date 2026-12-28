// Original concise clues. Review cultural wording with the temple committee.
const groups = [
['deity', 'Bhagwan & Devi Devta', [
['Shri Ram','श्री राम','Who is the hero of the Ramayana and prince of Ayodhya?'],
['Shri Krishna','श्री कृष्ण','Who lifted Govardhan Parvat in Hindu tradition?'],
['Mahadev','महादेव','Who is also known as Neelkanth?'],
['Shri Ganesh','श्री गणेश','Who is revered as the remover of obstacles?'],
['Hanuman Ji','हनुमान जी','Who brought the Sanjeevani herb in the Ramayana?'],
['Maa Durga','माँ दुर्गा','Who defeated Mahishasura in the Devi Mahatmya?'],
['Maa Lakshmi','माँ लक्ष्मी','Which Devi is associated with prosperity and auspiciousness?'],
['Maa Saraswati','माँ सरस्वती','Which Devi is associated with learning, music and the veena?'],
['Shri Vishnu','श्री विष्णु','Who is described as the preserver in the Trimurti?'],
['Shri Kartikeya','श्री कार्तिकेय','Which son of Shiva is also known as Skanda and Murugan?'],
['Maa Parvati','माँ पार्वती','Who is the daughter of the Himalayas in Hindu tradition?'],
['Maa Kali','माँ काली','Which fierce form of Devi is often depicted with dark complexion?'],
['Shri Brahma','श्री ब्रह्मा','Who is described as the creator in the Trimurti?'],
['Surya Dev','सूर्य देव','Which Devata is associated with the Sun?'],
['Shri Narasimha','श्री नरसिंह','Which avatar of Vishnu has the form of a man and lion?'],
['Shri Vamana','श्री वामन','Which avatar of Vishnu asked King Bali for three steps of land?'],
['Shri Varaha','श्री वराह','Which avatar of Vishnu has the form of a boar?'],
['Shri Matsya','श्री मत्स्य','Which avatar of Vishnu appears in the form of a fish?'],
['Shri Kurma','श्री कूर्म','Which avatar of Vishnu takes the form of a tortoise?'],
['Shri Parashurama','श्री परशुराम','Which avatar of Vishnu is associated with an axe?'],
['Shri Jagannath','श्री जगन्नाथ','Which form of Bhagwan is central to the Rath Yatra of Puri?'],
['Shri Venkateswara','श्री वेंकटेश्वर','Which form of Vishnu is worshipped on the Tirumala hills?'],
['Maa Sita','माँ सीता','Who is the daughter of King Janaka in the Ramayana?'],
['Shri Radha','श्री राधा','Who is revered for her divine love and devotion to Shri Krishna?']]],
['india','Bharat Darshan',[
['Ayodhya','अयोध्या','Which city is revered as Shri Ram’s birthplace?'],
['Vrindavan','वृंदावन','Which Braj town is home to the famous Banke Bihari Temple?'],
['Kedarnath','केदारनाथ','Which Himalayan Jyotirlinga is near the Mandakini River?'],
['Somnath','सोमनाथ','Which celebrated Jyotirlinga is on the coast of Gujarat?'],
['Rameswaram','रामेश्वरम','Which Tamil Nadu island town is home to Ramanathaswamy Temple?'],
['Vaishno Devi','वैष्णो देवी','Which sacred shrine is reached via a pilgrimage from Katra?'],
['Tirupati','तिरुपति','Which Andhra Pradesh city is a gateway to the Tirumala shrine?'],
['Jagannath Puri','जगन्नाथ पुरी','Which Odisha pilgrimage city hosts the famous Jagannath Rath Yatra?'],
['Badrinath','बद्रीनाथ','Which Char Dham shrine dedicated to Vishnu lies by the Alaknanda?'],
['Kashi Vishwanath','काशी विश्वनाथ','Which Jyotirlinga shrine is located in Varanasi?'],
['Mathura','मथुरा','Which city is revered as Shri Krishna’s birthplace?'],
['Dwarka','द्वारका','Which Gujarat city is associated with Shri Krishna’s kingdom?'],
['Haridwar','हरिद्वार','Which Uttarakhand city is famous for Ganga Aarti at Har Ki Pauri?'],
['Prayagraj','प्रयागराज','Which city is home to the Triveni Sangam?'],
['Ujjain Mahakaleshwar','उज्जैन महाकालेश्वर','Which Madhya Pradesh city is home to Mahakaleshwar Jyotirlinga?'],
['Omkareshwar','ओंकारेश्वर','Which Jyotirlinga shrine is on an island in the Narmada?'],
['Sabarimala','सबरीमला','Which Kerala pilgrimage shrine is associated with Bhagwan Ayyappa?'],
['Meenakshi Temple','मीनाक्षी मंदिर','Which Madurai temple is dedicated to Devi Meenakshi and Sundareswarar?'],
['Kamakhya Temple','कामाख्या मंदिर','Which Shakti Peeth is on Nilachal Hill in Guwahati?'],
['Gangotri','गंगोत्री','Which Himalayan pilgrimage shrine is dedicated to Maa Ganga?'],
['Yamunotri','यमुनोत्री','Which Char Dham shrine is dedicated to Maa Yamuna?'],
['Chidambaram','चिदंबरम','Which Tamil Nadu town is known for the Nataraja Temple?'],
['Srirangam','श्रीरंगम','Which temple island near Tiruchirappalli is dedicated to Ranganatha?'],
['Nashik Trimbakeshwar','नाशिक त्र्यंबकेश्वर','Which Jyotirlinga near Nashik is associated with the origin of the Godavari?']]],
['world','Vishwa Darshan',[
['Pashupatinath, Nepal','पशुपतिनाथ','Which famous Shiva shrine stands by the Bagmati River in Kathmandu?'],
['Batu Caves, Malaysia','बाटू गुफाएँ','Which cave complex near Kuala Lumpur is associated with Murugan?'],
['Prambanan, Indonesia','प्रम्बानन','Which historic Hindu temple complex is near Yogyakarta?'],
['BAPS Akshardham, USA','बीएपीएस अक्षरधाम','Which BAPS temple complex is located in Robbinsville, New Jersey, USA?'],
['Neasden Mandir, UK','नीसडन मंदिर','Which London mandir is located in Neasden?'],
['Koneswaram, Sri Lanka','कोणेश्वरम','Which Shiva temple overlooks the sea in Trincomalee?'],
['Sri Mariamman, Singapore','श्री मरियम्मन','Which historic Hindu temple stands on South Bridge Road in Singapore?'],
['Shiva Vishnu Temple, Australia','शिव विष्णु मंदिर','Which Hindu temple is in Carrum Downs near Melbourne?'],
['Grand Bassin, Mauritius','गंगा तलाव','Which sacred lake in Mauritius is also known as Ganga Talao?'],
['Sri Siva Subramaniya, Fiji','श्री शिव सुब्रमण्य','Which colorful Murugan temple is located in Nadi?'],
['BAPS Mandir, Toronto','बीएपीएस मंदिर','Which BAPS mandir in Canada is located in Toronto?'],
['Hindu Temple of Atlanta, USA','अटलांटा हिंदू मंदिर','Which Georgia Hindu temple in Riverdale has shrines for Venkateswara and Shiva?']]]
];
const additions = [
  [
    [
      "Lakshman",
      "लक्ष्मण",
      "Which brother of Shri Ram accompanied him and Maa Sita during the forest exile?"
    ],
    [
      "Bharat",
      "भरत",
      "Which brother of Shri Ram placed Ram’s padukas on the throne of Ayodhya?"
    ],
    [
      "Shatrughna",
      "शत्रुघ्न",
      "Which brother of Shri Ram was the twin of Lakshman?"
    ],
    [
      "Raja Dasharath",
      "राजा दशरथ",
      "Who was the father of Shri Ram and king of Ayodhya?"
    ],
    [
      "Maa Kaushalya",
      "माँ कौशल्या",
      "Who was the mother of Shri Ram?"
    ],
    [
      "Rishi Vishwamitra",
      "ऋषि विश्वामित्र",
      "Which rishi took Ram and Lakshman to protect his yajna from demons?"
    ],
    [
      "Rishi Vashishtha",
      "ऋषि वशिष्ठ",
      "Which rishi was the royal guru of King Dasharath’s family?"
    ],
    [
      "Maharishi Valmiki",
      "महर्षि वाल्मीकि",
      "Who is traditionally credited with composing the Sanskrit Ramayana?"
    ],
    [
      "Goswami Tulsidas",
      "गोस्वामी तुलसीदास",
      "Who composed the Ramcharitmanas in Awadhi?"
    ],
    [
      "Shabari",
      "शबरी",
      "Which devotee welcomed Shri Ram at her hermitage with berries?"
    ],
    [
      "Jatayu",
      "जटायु",
      "Which heroic bird tried to rescue Maa Sita from Ravana?"
    ],
    [
      "Sugriva",
      "सुग्रीव",
      "Which vanara king became Shri Ram’s ally in the search for Maa Sita?"
    ],
    [
      "Vibhishana",
      "विभीषण",
      "Which brother of Ravana joined Shri Ram and later became king of Lanka?"
    ],
    [
      "Prahlad",
      "प्रह्लाद",
      "Which young devotee of Vishnu was protected from Hiranyakashipu by Narasimha?"
    ],
    [
      "Dhruva",
      "ध्रुव",
      "Which young devotee is associated with the Pole Star, Dhruva Tara?"
    ],
    [
      "Arjuna",
      "अर्जुन",
      "To which Pandava did Shri Krishna teach the Bhagavad Gita?"
    ],
    [
      "Bhima",
      "भीम",
      "Which Pandava was renowned for his strength and skill with the mace?"
    ],
    [
      "Yudhishthira",
      "युधिष्ठिर",
      "Who was the eldest of the five Pandavas?"
    ],
    [
      "Draupadi",
      "द्रौपदी",
      "Who was the daughter of King Drupada and wife of the five Pandavas?"
    ],
    [
      "Maa Kunti",
      "माँ कुंती",
      "Who was the mother of Yudhishthira, Bhima and Arjuna?"
    ],
    [
      "Bhishma",
      "भीष्म",
      "Which Mahabharata elder was known for his solemn lifelong vow and lay on a bed of arrows?"
    ],
    [
      "Abhimanyu",
      "अभिमन्यु",
      "Which son of Arjuna and Subhadra entered the Chakravyuha?"
    ],
    [
      "Karna",
      "कर्ण",
      "Which warrior was born to Kunti with divine armor and earrings?"
    ],
    [
      "Maharishi Ved Vyasa",
      "महर्षि वेदव्यास",
      "Who is traditionally credited with composing the Mahabharata?"
    ],
    [
      "Maa Ganga",
      "माँ गंगा",
      "Which river goddess descended to Earth through Mahadev’s matted hair?"
    ],
    [
      "Bhagwan Ayyappa",
      "भगवान अयप्पा",
      "Which deity is worshipped at Sabarimala in Kerala?"
    ]
  ],
  [
    [
      "Rishikesh",
      "ऋषिकेश",
      "Which city on the Ganga in Uttarakhand is famous for Lakshman Jhula and yoga ashrams?"
    ],
    [
      "Amarnath",
      "अमरनाथ",
      "Which Himalayan cave shrine in Kashmir is known for its naturally formed ice lingam?"
    ],
    [
      "Kanchipuram",
      "कांचीपुरम",
      "Which Tamil Nadu temple city is home to Kamakshi Amman Temple?"
    ],
    [
      "Chitrakoot",
      "चित्रकूट",
      "At which sacred place associated with Ram’s exile is Bharat Milap celebrated?"
    ],
    [
      "Panchavati",
      "पंचवटी",
      "Which place in Nashik is associated with the forest dwelling of Ram, Sita and Lakshman?"
    ],
    [
      "Naimisharanya",
      "नैमिषारण्य",
      "Which ancient pilgrimage site in Uttar Pradesh is known for Chakra Tirtha and gatherings of rishis?"
    ],
    [
      "Gokul",
      "गोकुल",
      "Which Braj village is associated with Nanda Baba and Yashoda Maa raising young Krishna?"
    ],
    [
      "Barsana",
      "बरसाना",
      "Which town is traditionally associated with Shri Radha and famous for Lathmar Holi?"
    ],
    [
      "Govardhan",
      "गोवर्धन",
      "Which sacred hill in Braj did Shri Krishna lift to shelter the villagers from rain?"
    ],
    [
      "Kurukshetra",
      "कुरुक्षेत्र",
      "At which place in Haryana did the Mahabharata war take place?"
    ],
    [
      "Udupi",
      "उडुपी",
      "Which Karnataka town is known for the Shri Krishna Matha associated with Madhvacharya?"
    ],
    [
      "Sringeri",
      "श्रृंगेरी",
      "Which Karnataka town is home to the Sharada Peetham associated with Adi Shankaracharya?"
    ],
    [
      "Palani",
      "पलनी",
      "Which Tamil Nadu hill town has a famous Murugan temple called Dhandayuthapani Swamy?"
    ],
    [
      "Brihadeeswara Temple",
      "बृहदीश्वर मंदिर",
      "Which grand Chola-era Shiva temple stands in Thanjavur?"
    ],
    [
      "Siddhivinayak Temple",
      "सिद्धिविनायक मंदिर",
      "Which famous Ganesh mandir is located in Prabhadevi, Mumbai?"
    ],
    [
      "Shirdi",
      "शिरडी",
      "Which Maharashtra town is associated with Sai Baba?"
    ],
    [
      "Shani Shingnapur",
      "शनि शिंगणापुर",
      "Which Maharashtra village is famous for an open-air shrine dedicated to Shani Dev?"
    ],
    [
      "Ambaji",
      "अंबाजी",
      "Which Gujarat pilgrimage town is home to a famous shrine of Arasuri Amba Maa?"
    ],
    [
      "Dakor",
      "डाकोर",
      "Which Gujarat town is known for Ranchhodraiji Mandir, dedicated to Shri Krishna?"
    ],
    [
      "Akshardham, Delhi",
      "अक्षरधाम, दिल्ली",
      "Which Swaminarayan temple complex is situated near the Yamuna in India’s capital?"
    ],
    [
      "Kalighat Temple",
      "कालीघाट मंदिर",
      "Which famous Maa Kali temple is located in Kolkata?"
    ]
  ],
  [
    [
      "Janaki Mandir, Nepal",
      "जानकी मंदिर, नेपाल",
      "Which temple dedicated to Maa Sita is located in Janakpur, Nepal?"
    ],
    [
      "Muktinath, Nepal",
      "मुक्तिनाथ, नेपाल",
      "Which Vishnu pilgrimage shrine in Nepal’s Mustang region is known for 108 sacred waterspouts?"
    ],
    [
      "Angkor Wat, Cambodia",
      "अंगकोर वाट, कंबोडिया",
      "Which historic Cambodian temple, originally dedicated to Vishnu, appears on Cambodia’s flag?"
    ]
  ]
];
groups.forEach((g,i)=>g[2].push(...additions[i]));
const allContent = groups.flatMap(([category,label,entries])=>entries.map(([name,hindi,clue],i)=>({id:`${category}-${i+1}`,category,label,name,hindi,clue})));
// Retired overseas entries are retained for saved tickets and existing rooms.
const activeWorld=new Set(['world-1','world-4','world-13','world-14','world-15']);
const content=allContent.filter(x=>x.category!=='world'||activeWorld.has(x.id));
module.exports={content,allContent,groups};
