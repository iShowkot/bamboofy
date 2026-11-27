// Bamboo School course content. Every string is [English, বাংলা].
// Our own words, released CC BY-SA 4.0. Facts are drawn from the sources listed per unit.
// Status: DRAFT, awaiting expert review. Bangla: awaiting native review.

export const SOURCES = {
  liese: 'Liese & Tang (eds.), Bamboo: The Plant and its Uses, Springer, 2015',
  janssen: 'Janssen, Building with Bamboo: A Handbook, 2nd ed., 1995',
  inbar: 'INBAR, International Bamboo and Rattan Organisation (inbar.int)',
  preserve: 'Liese & Kumar, Bamboo Preservation Compendium, INBAR, 2003',
  iso: 'ISO 22156:2021, Bamboo structures: Bamboo culms, structural design',
  minke: 'Minke, Building with Bamboo: Design and Technology of a Sustainable Architecture, 2012'
};

export const DEEPER = { url: 'https://bamboou.com/blog/', label: ['Go deeper on the Bamboo U blog', 'Bamboo U ব্লগে আরও পড়ুন'] };

export const UNITS = [
  {
    id: 'u1', title: ['Meet bamboo', 'বাঁশের সঙ্গে পরিচয়'],
    sources: ['liese', 'inbar'],
    lessons: [
      {
        id: 'u1l1', title: ['Grass, not a tree', 'গাছ নয়, ঘাস'],
        cards: [
          { type: 'learn', art: 'grow', text: ['Bamboo is a giant grass, not a tree. There are around 1,600 species around the world.', 'বাঁশ গাছ নয়, এটা এক বিশাল ঘাস। পৃথিবীতে প্রায় ১,৬০০ প্রজাতির বাঁশ আছে।'] },
          { type: 'learn', art: 'grow', text: ['A new shoot reaches its full height in just a few months. Some species grow close to a metre in a single day.', 'নতুন কোঁড় মাত্র কয়েক মাসেই পুরো উচ্চতায় পৌঁছে যায়। কিছু প্রজাতি একদিনেই প্রায় এক মিটার বাড়ে।'] },
          { type: 'learn', art: 'grow', text: ['After that it never gets wider. Over the next 3–5 years it hardens on the inside.', 'এরপর বাঁশ আর মোটা হয় না। পরের ৩–৫ বছর ধরে ভেতরে ভেতরে শক্ত হতে থাকে।'] },
          { type: 'choice', q: ['A shoot comes up 10 cm wide. How wide will the culm be in 4 years?', 'একটা কোঁড় ১০ সেমি চওড়া হয়ে উঠল। ৪ বছর পর বাঁশটা কতটা চওড়া হবে?'],
            opts: [['About 10 cm, the same', 'প্রায় ১০ সেমি, একই রকম'], ['About 20 cm', 'প্রায় ২০ সেমি'], ['About 40 cm', 'প্রায় ৪০ সেমি']], a: 0,
            why: ['Bamboo has no growth rings. A culm keeps the width it was born with: it gets harder, not wider.', 'বাঁশে গাছের মতো বর্ষবলয় হয় না। কোঁড় যত চওড়া হয়ে ওঠে, বাঁশ ততটাই থাকে: মোটা হয় না, শুধু শক্ত হয়।'] },
          { type: 'choice', q: ['True or false: bamboo is a kind of tree.', 'সত্যি না মিথ্যা: বাঁশ এক ধরনের গাছ।'],
            opts: [['True', 'সত্যি'], ['False', 'মিথ্যা']], a: 1,
            why: ['False. Bamboo belongs to the grass family, the same family as rice and sugarcane.', 'মিথ্যা। বাঁশ ঘাস পরিবারের সদস্য, ধান আর আখের আত্মীয়।'] }
        ]
      },
      {
        id: 'u1l2', title: ['Culm, node, wall', 'কাণ্ড, গিঁট, দেয়াল'],
        cards: [
          { type: 'learn', art: 'culm', text: ['The stem of a bamboo is called a culm. It is a tube: a hard wall around a hollow.', 'বাঁশের কাণ্ডকে ইংরেজিতে কাল্‌ম (culm) বলে। এটা একটা নল: শক্ত দেয়ালের ভেতরে ফাঁপা।'] },
          { type: 'learn', art: 'culm', text: ['Every so often the tube is closed by a node, a solid wall inside the culm. The hollow part between two nodes is an internode.', 'কিছুদূর পরপর একটা গিঁট নলটাকে বন্ধ করে দেয়, ভেতরে শক্ত একটা পর্দা থাকে। দুই গিঁটের মাঝের ফাঁপা অংশকে পর্ব বলে।'] },
          { type: 'learn', art: 'culm', text: ['The wall is thickest near the ground and gets thinner towards the top.', 'বাঁশের দেয়াল গোড়ার দিকে সবচেয়ে পুরু, আগার দিকে ক্রমশ পাতলা।'] },
          { type: 'choice', q: ['Where is the culm wall thickest?', 'বাঁশের দেয়াল কোথায় সবচেয়ে পুরু?'],
            opts: [['At the bottom', 'গোড়ায়'], ['In the middle', 'মাঝখানে'], ['At the top', 'আগায়']], a: 0,
            why: ['At the bottom. That is why the base of a culm makes the best post and the top is lighter work.', 'গোড়ায়। তাই বাঁশের গোড়ার অংশ খুঁটির জন্য সবচেয়ে ভালো, আগার অংশ হালকা কাজের জন্য।'] },
          { type: 'match', q: ['Match each word to what it means.', 'প্রতিটা শব্দের সঙ্গে তার মানে মেলান।'],
            pairs: [[['Culm', 'কাণ্ড'], ['The whole stem', 'পুরো বাঁশটা']], [['Node', 'গিঁট'], ['Ring with a wall inside', 'ভেতরে পর্দাওয়ালা বলয়']], [['Internode', 'পর্ব'], ['Hollow part between nodes', 'দুই গিঁটের মাঝের ফাঁপা অংশ']]] }
        ]
      },
      {
        id: 'u1l3', title: ['Why so strong?', 'এত শক্ত কেন?'],
        cards: [
          { type: 'learn', art: 'fibres', text: ['Bamboo is packed with long fibres running along its length, like thousands of tiny ropes.', 'বাঁশের ভেতরে লম্বালম্বি হাজার হাজার আঁশ, যেন অসংখ্য সরু দড়ি পাশাপাশি।'] },
          { type: 'learn', art: 'fibres', text: ['The fibres crowd towards the outside of the wall, exactly where bending needs them most.', 'আঁশগুলো দেয়ালের বাইরের দিকে বেশি ঘন, ঠিক যেখানে বাঁকানোর সময় সবচেয়ে বেশি দরকার।'] },
          { type: 'choice', art: 'culm', q: ['Which part stops a culm from buckling and keeps a crack from running?', 'বাঁশের কোন অংশ কাণ্ডকে চেপে যাওয়া আর ফাটল ছড়ানো থেকে রক্ষা করে?'],
            opts: [['The node', 'গিঁট'], ['The outer wall', 'বাইরের দেয়াল'], ['The hollow inside', 'ভেতরের ফাঁপা অংশ']], a: 0,
            why: ['Each node hides a solid wall inside the culm. Like the rungs of a ladder, nodes stop the tube from buckling and slow a split down.', 'প্রতিটা গিঁটের ভেতরে একটা শক্ত পর্দা থাকে। মইয়ের ধাপের মতো এগুলো নলটাকে চেপে যেতে দেয় না আর ফাটল আটকে দেয়।'] },
          { type: 'choice', q: ['Why is a tube a smart shape for a stem?', 'কাণ্ডের জন্য নল আকৃতি কেন বুদ্ধিমানের কাজ?'],
            opts: [['Most material sits far from the centre, where bending needs it', 'বেশিরভাগ উপাদান কেন্দ্র থেকে দূরে, যেখানে বাঁকানোর সময় দরকার'], ['Water can flow inside it', 'ভেতর দিয়ে পানি যেতে পারে'], ['It is easier to cut', 'কাটা সহজ']], a: 0,
            why: ['A tube puts its material at the edges, so it is stiff for very little weight. Steel scaffold pipes use the same trick.', 'নল তার উপাদান কিনারায় রাখে, তাই কম ওজনেই শক্ত হয়। লোহার পাইপের ভারাও একই কৌশল ব্যবহার করে।'] }
        ]
      },
      {
        id: 'u1l4', title: ['Light but tough', 'হালকা অথচ মজবুত'],
        cards: [
          { type: 'learn', art: 'quake', text: ['In an earthquake, the ground pushes a building with a force that grows with its weight. Light bamboo gets pushed far less than heavy concrete.', 'ভূমিকম্পে মাটি ভবনকে যে জোরে ধাক্কা দেয়, তা ভবনের ওজনের সঙ্গে বাড়ে। হালকা বাঁশ ভারী কংক্রিটের চেয়ে অনেক কম ধাক্কা খায়।'] },
          { type: 'learn', art: 'quake', text: ['Bamboo also bends before it breaks, so a well-joined frame can sway and come back.', 'বাঁশ ভাঙার আগে বাঁকে, তাই ভালোভাবে জোড়া দেওয়া কাঠামো দুলে আবার ফিরে আসতে পারে।'] },
          { type: 'choice', q: ['Why does a light house usually do better in an earthquake?', 'ভূমিকম্পে হালকা ঘর সাধারণত কেন ভালো টেকে?'],
            opts: [['The ground pushes it with less force', 'মাটি একে কম জোরে ধাক্কা দেয়'], ['Light houses are always taller', 'হালকা ঘর সবসময় বেশি উঁচু হয়'], ['Earthquakes skip light houses', 'ভূমিকম্প হালকা ঘর এড়িয়ে যায়']], a: 0,
            why: ['The push from an earthquake is roughly mass × ground acceleration. Less mass, less push.', 'ভূমিকম্পের ধাক্কা মোটামুটি ভর × মাটির ত্বরণ। ভর কম, ধাক্কাও কম।'] },
          { type: 'learn', art: 'grow', text: ['A clump keeps sending up new shoots after you harvest, so a well-managed grove gives you bamboo every year.', 'বাঁশ কাটার পরেও ঝাড় নতুন কোঁড় ছাড়তে থাকে। ঠিকমতো যত্ন নিলে প্রতি বছর বাঁশ পাওয়া যায়।'] },
          { type: 'choice', q: ['True or false: cutting mature culms kills the clump.', 'সত্যি না মিথ্যা: পাকা বাঁশ কাটলে ঝাড় মরে যায়।'],
            opts: [['True', 'সত্যি'], ['False', 'মিথ্যা']], a: 1,
            why: ['False. Taking mature culms, and leaving young ones, keeps a clump healthy and productive.', 'মিথ্যা। পাকা বাঁশ কেটে কচি বাঁশ রেখে দিলে ঝাড় সুস্থ থাকে, ফলনও ভালো হয়।'] }
        ]
      }
    ]
  },
  {
    id: 'u2', title: ['Know your species', 'প্রজাতি চিনুন'],
    sources: ['inbar', 'janssen', 'liese'],
    lessons: [
      {
        id: 'u2l1', title: ['Clumping or running', 'ঝাড় না ছড়ানো'],
        cards: [
          { type: 'learn', art: 'clump', text: ['Clumping bamboos grow in tight groups from the same spot. Most big tropical building bamboos, including those in Bangladesh, are clumping.', 'ঝাড়ের বাঁশ একই জায়গা থেকে ঘন হয়ে বাড়ে। বাংলাদেশসহ গরম দেশের বেশিরভাগ বড় নির্মাণের বাঁশই ঝাড়ের।'] },
          { type: 'learn', art: 'clump', text: ['Running bamboos send roots far underground and pop up metres away. They can spread fast.', 'ছড়ানো বাঁশের শিকড় মাটির নিচে দূরে চলে যায়, কয়েক মিটার দূরে নতুন কোঁড় বের হয়। এরা দ্রুত ছড়ায়।'] },
          { type: 'choice', q: ['Which bamboo is less likely to invade your neighbour’s garden?', 'কোন বাঁশ প্রতিবেশীর বাগানে ঢুকে পড়ার সম্ভাবনা কম?'],
            opts: [['Clumping', 'ঝাড়ের বাঁশ'], ['Running', 'ছড়ানো বাঁশ']], a: 0,
            why: ['Clumping bamboo stays where you plant it and grows outwards slowly.', 'ঝাড়ের বাঁশ যেখানে লাগাবেন সেখানেই থাকে, ধীরে ধীরে চারপাশে বাড়ে।'] }
        ]
      },
      {
        id: 'u2l2', title: ['The big builders', 'বড় নির্মাণের বাঁশ'],
        cards: [
          { type: 'learn', art: 'sizes', text: ['Dendrocalamus asper, called Petung in Indonesia: wide, thick-walled and tall. Used for posts, beams and big arches.', 'ডেনড্রোক্যালামাস অ্যাসপার, ইন্দোনেশিয়ায় পেটুং: মোটা, পুরু দেয়াল, লম্বা। খুঁটি, বিম আর বড় খিলানে ব্যবহার হয়।'] },
          { type: 'learn', art: 'sizes', text: ['Guadua angustifolia from South America: tall and strong, the backbone of bamboo buildings in Colombia.', 'দক্ষিণ আমেরিকার গুয়াদুয়া অ্যাঙ্গুস্টিফোলিয়া: লম্বা আর শক্ত, কলম্বিয়ার বাঁশের ঘরের মেরুদণ্ড।'] },
          { type: 'learn', art: 'sizes', text: ['Bambusa balcooa, Borak in Bangladesh: thick-walled and strong, the local workhorse for posts and frames.', 'বাম্বুসা বালকুয়া, বাংলাদেশে বরাক: পুরু দেয়াল, শক্ত। খুঁটি আর কাঠামোর জন্য দেশের ভরসার বাঁশ।'] },
          { type: 'match', q: ['Match each bamboo to where it is famous.', 'প্রতিটা বাঁশকে তার পরিচিত জায়গার সঙ্গে মেলান।'],
            pairs: [[['Petung', 'পেটুং'], ['Bali, Indonesia', 'বালি, ইন্দোনেশিয়া']], [['Guadua', 'গুয়াদুয়া'], ['Colombia', 'কলম্বিয়া']], [['Borak', 'বরাক'], ['Bangladesh', 'বাংলাদেশ']]] },
          { type: 'choice', q: ['You need a post to hold up a roof. What do you look for?', 'ছাদ ধরে রাখার জন্য খুঁটি দরকার। কী দেখে বাছবেন?'],
            opts: [['A wide culm with a thick wall', 'মোটা বাঁশ, পুরু দেয়াল'], ['A slim culm with a thin wall', 'সরু বাঁশ, পাতলা দেয়াল'], ['Any culm, they are all the same', 'যেকোনো বাঁশ, সব একই']], a: 0,
            why: ['A wide, thick-walled culm carries far more load and is much harder to crush.', 'মোটা, পুরু দেয়ালের বাঁশ অনেক বেশি ভার নেয় আর সহজে চ্যাপ্টা হয় না।'] }
        ]
      },
      {
        id: 'u2l3', title: ['Everyday bamboos', 'রোজকার বাঁশ'],
        cards: [
          { type: 'learn', art: 'sizes', text: ['Melocanna baccifera, Muli: slim, thin-walled, straight and plentiful in the Chittagong Hill Tracts. Perfect for walls, mats and weaving.', 'মেলোকানা ব্যাক্সিফেরা, মুলি বাঁশ: সরু, পাতলা দেয়াল, সোজা, পার্বত্য চট্টগ্রামে প্রচুর। বেড়া, চাটাই আর বুননের জন্য দারুণ।'] },
          { type: 'learn', art: 'beetle', text: ['Bambusa vulgaris, common bamboo: found almost everywhere, but often high in starch, so beetles love it. Use it for structure only when well treated.', 'বাম্বুসা ভালগারিস, সাধারণ বাঁশ: প্রায় সব জায়গায় পাওয়া যায়, কিন্তু এতে শ্বেতসার বেশি থাকে বলে পোকা খুব পছন্দ করে। ভালো শোধন ছাড়া কাঠামোতে না দেওয়াই ভালো।'] },
          { type: 'choice', q: ['What is Muli best for?', 'মুলি বাঁশ কীসের জন্য সবচেয়ে ভালো?'],
            opts: [['Walls, mats and weaving', 'বেড়া, চাটাই আর বুনন'], ['The main posts of a house', 'ঘরের প্রধান খুঁটি'], ['A long bridge over a stream', 'ছড়ার ওপর লম্বা সাঁকো']], a: 0,
            why: ['Muli is light and easy to split and weave. For heavy posts and spans, use a thick-walled species.', 'মুলি হালকা, সহজে চেরা আর বোনা যায়। ভারী খুঁটি বা লম্বা সাঁকোর জন্য পুরু দেয়ালের বাঁশ লাগে।'] }
        ]
      },
      {
        id: 'u2l4', title: ['Picking a good culm', 'ভালো বাঁশ বাছাই'],
        cards: [
          { type: 'learn', art: 'beetle', text: ['A good building culm is straight, mature and clean: no cracks, no tiny round holes, no soft spots.', 'নির্মাণের ভালো বাঁশ সোজা, পাকা আর পরিষ্কার: ফাটল নেই, ছোট গোল ছিদ্র নেই, নরম জায়গা নেই।'] },
          { type: 'match', q: ['What does each sign tell you?', 'কোন লক্ষণ কী বলে?'],
            pairs: [[['Tiny holes and fine powder', 'ছোট ছিদ্র আর মিহি গুঁড়ো'], ['Beetles are eating it', 'পোকা খাচ্ছে']], [['A long crack', 'লম্বা ফাটল'], ['Weak when it bends', 'বাঁকালে দুর্বল']], [['Shiny green, sheath still on', 'চকচকে সবুজ, খোসা লেগে আছে'], ['Too young to build with', 'নির্মাণের জন্য বেশি কচি']]] },
          { type: 'choice', q: ['You find tiny round holes and fine powder on a culm. What do you do?', 'বাঁশে ছোট গোল ছিদ্র আর মিহি গুঁড়ো দেখলেন। কী করবেন?'],
            opts: [['Put it aside, don’t build with it', 'আলাদা করে রাখুন, নির্মাণে নয়'], ['Paint over the holes', 'ছিদ্রের ওপর রং করে দিন'], ['Use it for the main beam', 'প্রধান বিমে লাগান']], a: 0,
            why: ['That powder is a sign of borer beetles working inside. The culm is already weakened.', 'ওই গুঁড়ো মানে ভেতরে ঘুণপোকা কাজ করছে। বাঁশটা আগেই দুর্বল হয়ে গেছে।'] }
        ]
      }
    ]
  },
  {
    id: 'u3', title: ['Harvest & treat', 'কাটা ও শোধন'],
    sources: ['preserve', 'janssen', 'inbar'],
    lessons: [
      {
        id: 'u3l1', title: ['When it is ready', 'কখন কাটবেন'],
        cards: [
          { type: 'learn', art: 'age', text: ['Cut culms that are 3–5 years old. Younger culms are soft and shrink a lot as they dry.', '৩–৫ বছর বয়সী বাঁশ কাটুন। কচি বাঁশ নরম, শুকালে অনেক সংকুচিত হয়।'] },
          { type: 'learn', art: 'age', text: ['Mark new shoots each year with paint or the year’s number, so you always know their age.', 'প্রতি বছর নতুন কোঁড়ে রং বা সালের সংখ্যা দিয়ে চিহ্ন দিন, তাহলে সবসময় বয়স জানা থাকবে।'] },
          { type: 'choice', q: ['Which culm do you harvest for building?', 'নির্মাণের জন্য কোন বাঁশ কাটবেন?'],
            opts: [['1 year old', '১ বছর বয়সী'], ['4 years old', '৪ বছর বয়সী'], ['10 years old', '১০ বছর বয়সী']], a: 1,
            why: ['Around 3–5 years is the sweet spot. Very old culms can be past their best and dry inside.', '৩–৫ বছরই সেরা সময়। খুব পুরোনো বাঁশ ভেতরে শুকিয়ে দুর্বল হয়ে যেতে পারে।'] }
        ]
      },
      {
        id: 'u3l2', title: ['How to cut', 'কীভাবে কাটবেন'],
        cards: [
          { type: 'learn', art: 'cut', text: ['Harvest in the dry season, when the culm holds less starch and water. Fewer beetles, and it dries faster.', 'শুকনো মৌসুমে কাটুন, তখন বাঁশে শ্বেতসার আর পানি কম থাকে। পোকা কম ধরে, তাড়াতাড়ি শুকায়।'] },
          { type: 'learn', art: 'cut', text: ['Cut just above a node, close to the ground. A cut in the middle of an internode leaves a cup that fills with rain and rots.', 'গিঁটের ঠিক ওপরে, মাটির কাছ ঘেঁষে কাটুন। পর্বের মাঝখানে কাটলে একটা বাটির মতো হয়, বৃষ্টির পানি জমে পচে যায়।'] },
          { type: 'learn', art: 'cut', text: ['Many growers also cut early in the morning or by the moon. These are traditions and the evidence is mixed, but the dry-season rule is solid.', 'অনেকে ভোরে বা চাঁদ দেখে কাটেন। এগুলো প্রথা, এর প্রমাণ মিশ্র। তবে শুকনো মৌসুমে কাটার নিয়মটা নিশ্চিত।'] },
          { type: 'choice', q: ['Where do you make the cut?', 'কোথায় কাটবেন?'],
            opts: [['Just above a node', 'গিঁটের ঠিক ওপরে'], ['In the middle of an internode', 'পর্বের মাঝখানে'], ['Anywhere is fine', 'যেকোনো জায়গায়']], a: 0,
            why: ['Cutting just above a node leaves a closed top, so rain runs off and the stump stays healthy.', 'গিঁটের ঠিক ওপরে কাটলে মাথাটা বন্ধ থাকে, বৃষ্টির পানি জমে না, গোড়া সুস্থ থাকে।'] }
        ]
      },
      {
        id: 'u3l3', title: ['Why treat?', 'কেন শোধন করবেন'],
        cards: [
          { type: 'learn', art: 'beetle', text: ['Bamboo stores starch, a kind of sugar. Beetles, termites and fungi come to eat it.', 'বাঁশে শ্বেতসার জমা থাকে, এক ধরনের চিনি। ঘুণপোকা, উইপোকা আর ছত্রাক এটা খেতে আসে।'] },
          { type: 'learn', art: 'beetle', text: ['Untreated bamboo used outdoors may last only a few years. Treated, dry and well protected, it can last for decades.', 'শোধন না করা বাঁশ বাইরে মাত্র কয়েক বছর টেকে। শোধন করা, শুকনো, ভালোভাবে সুরক্ষিত বাঁশ কয়েক দশক টিকতে পারে।'] },
          { type: 'choice', q: ['True or false: treating bamboo is only about looks.', 'সত্যি না মিথ্যা: বাঁশ শোধন শুধু দেখতে সুন্দর করার জন্য।'],
            opts: [['True', 'সত্যি'], ['False', 'মিথ্যা']], a: 1,
            why: ['False. Treatment protects the starch inside from insects and fungi. It is what makes bamboo last.', 'মিথ্যা। শোধন ভেতরের শ্বেতসারকে পোকা আর ছত্রাক থেকে বাঁচায়। এতেই বাঁশ টেকসই হয়।'] }
        ]
      },
      {
        id: 'u3l4', title: ['How to treat', 'কীভাবে শোধন করবেন'],
        cards: [
          { type: 'learn', art: 'tank', text: ['A common method: soak the culms in a borax and boric acid solution for about a week. Pierce the inner node walls first so the solution reaches every part.', 'প্রচলিত পদ্ধতি: বোরাক্স আর বোরিক অ্যাসিডের দ্রবণে বাঁশ প্রায় এক সপ্তাহ ভিজিয়ে রাখুন। আগে ভেতরের গিঁটের পর্দা ফুটো করে দিন, যাতে দ্রবণ সব জায়গায় পৌঁছায়।'] },
          { type: 'learn', art: 'safety', text: ['Safety first: wear gloves and a mask, keep children, animals and drinking water away, and never pour used solution into a stream or field.', 'নিরাপত্তা আগে: গ্লাভস আর মাস্ক পরুন। শিশু, পশু আর খাবার পানি দূরে রাখুন। ব্যবহৃত দ্রবণ কখনো ছড়া বা খেতে ফেলবেন না।'] },
          { type: 'learn', art: 'tank', text: ['Low-cost options: soaking in running water for several weeks washes starch out, and smoking over a fire helps too. They protect less than borax.', 'কম খরচের উপায়: কয়েক সপ্তাহ প্রবাহিত পানিতে ভিজিয়ে রাখলে শ্বেতসার ধুয়ে যায়, আগুনের ধোঁয়াও কাজে দেয়। তবে বোরাক্সের চেয়ে সুরক্ষা কম।'] },
          { type: 'order', q: ['Put these steps in order.', 'ধাপগুলো সাজান।'],
            steps: [['Harvest a 3–5 year culm in the dry season', 'শুকনো মৌসুমে ৩–৫ বছরের বাঁশ কাটুন'], ['Pierce the inner node walls', 'ভেতরের গিঁটের পর্দা ফুটো করুন'], ['Soak in borax and boric acid', 'বোরাক্স-বোরিক অ্যাসিডে ভেজান'], ['Dry slowly in the shade, standing up', 'ছায়ায় খাড়া করে ধীরে শুকান'], ['Store off the ground, under a roof', 'মাটি থেকে উঁচুতে, ছাদের নিচে রাখুন']],
            why: ['Harvest, open, soak, dry, store. Rushing the drying in hot sun makes culms crack.', 'কাটা, ফুটো, ভেজানো, শুকানো, রাখা। কড়া রোদে তাড়াহুড়ো করে শুকালে বাঁশ ফেটে যায়।'] },
          { type: 'choice', q: ['After treatment, how should culms dry?', 'শোধনের পর বাঁশ কীভাবে শুকাবেন?'],
            opts: [['Slowly, in the shade', 'ধীরে, ছায়ায়'], ['Fast, in strong sun', 'তাড়াতাড়ি, কড়া রোদে'], ['Lying on wet grass', 'ভেজা ঘাসের ওপর শুইয়ে']], a: 0,
            why: ['Slow, shaded, airy drying keeps the culm from cracking and stops mould.', 'ছায়ায়, বাতাসে ধীরে শুকালে বাঁশ ফাটে না, ছত্রাকও ধরে না।'] }
        ]
      }
    ]
  },
  {
    id: 'u4', title: ['Strength & weakness', 'শক্তি ও দুর্বলতা'],
    sources: ['iso', 'janssen', 'minke'],
    lessons: [
      {
        id: 'u4l1', title: ['Strong along, weak across', 'লম্বায় শক্ত, আড়াআড়িতে দুর্বল'],
        cards: [
          { type: 'learn', art: 'fibres', text: ['Along its length, bamboo resists pulling and pushing very well. Across the grain, it splits easily.', 'লম্বালম্বি বাঁশ টান আর চাপ দুটোই খুব ভালো সামলায়। কিন্তু আড়াআড়ি দিক থেকে সহজে চিরে যায়।'] },
          { type: 'learn', art: 'split', text: ['That is why a nail hammered in, or a bolt without a drilled hole, can crack a culm from end to end.', 'তাই পেরেক ঠুকলে বা ছিদ্র না করে বোল্ট ঢোকালে বাঁশ এক মাথা থেকে আরেক মাথা পর্যন্ত ফেটে যেতে পারে।'] },
          { type: 'choice', q: ['How do you make a hole for a bolt?', 'বোল্টের জন্য ছিদ্র কীভাবে করবেন?'],
            opts: [['Drill it, close to a node', 'ড্রিল করুন, গিঁটের কাছে'], ['Hammer a big nail through', 'বড় পেরেক ঠুকে দিন'], ['Burn it with a hot rod', 'গরম শিক দিয়ে পুড়িয়ে দিন']], a: 0,
            why: ['A drilled hole cuts the fibres cleanly. Near a node, the inner wall helps stop a split.', 'ড্রিল আঁশ পরিষ্কারভাবে কাটে। গিঁটের কাছে হলে ভেতরের পর্দা ফাটল আটকাতে সাহায্য করে।'] },
          { type: 'bridge' }
        ]
      },
      {
        id: 'u4l2', title: ['Its enemies', 'বাঁশের শত্রু'],
        cards: [
          { type: 'learn', art: 'enemies', text: ['Bamboo has three enemies: sun, water and insects. Sun makes it crack and fade; standing water makes it rot.', 'বাঁশের তিন শত্রু: রোদ, পানি আর পোকা। রোদে ফাটে আর রং হারায়; জমে থাকা পানিতে পচে।'] },
          { type: 'learn', art: 'boots', text: ['The old rule: good boots and a good hat. Keep bamboo off the ground on a stone or concrete plinth, and under a roof with a wide overhang.', 'পুরোনো নিয়ম: ভালো জুতো আর ভালো টুপি। বাঁশকে পাথর বা কংক্রিটের বেদিতে মাটি থেকে উঁচুতে রাখুন, আর চওড়া কার্নিশের ছাদের নিচে রাখুন।'] },
          { type: 'choice', q: ['Which post will last longer?', 'কোন খুঁটি বেশি দিন টিকবে?'],
            opts: [['On a stone plinth, under a wide roof', 'পাথরের বেদিতে, চওড়া ছাদের নিচে'], ['Buried straight in the soil', 'সরাসরি মাটিতে পোঁতা'], ['Out in the open, in full sun', 'খোলা জায়গায়, পুরো রোদে']], a: 0,
            why: ['The plinth keeps it dry from below, the roof keeps rain and sun off from above. Boots and a hat.', 'বেদি নিচ থেকে শুকনো রাখে, ছাদ ওপর থেকে বৃষ্টি আর রোদ আটকায়। জুতো আর টুপি।'] }
        ]
      },
      {
        id: 'u4l3', title: ['Joints, the weak spot', 'জোড়, দুর্বল জায়গা'],
        cards: [
          { type: 'learn', art: 'joint', text: ['Most bamboo structures fail at the joints, not in the middle of a culm. A hollow end can crush where it is pressed or bolted.', 'বেশিরভাগ বাঁশের কাঠামো ভাঙে জোড়ে, বাঁশের মাঝখানে নয়। ফাঁপা মাথা চাপ বা বোল্টের জায়গায় চ্যাপ্টা হয়ে যেতে পারে।'] },
          { type: 'learn', art: 'joint', text: ['Keep a node close to every joint, or fill the end internode with cement mortar so it cannot crush.', 'প্রতিটা জোড়ের কাছে একটা গিঁট রাখুন, অথবা মাথার পর্বে সিমেন্টের মশলা ভরে দিন, তাহলে চ্যাপ্টা হবে না।'] },
          { type: 'choice', q: ['Where should a node be?', 'গিঁট কোথায় থাকা উচিত?'],
            opts: [['Close to the joint', 'জোড়ের কাছে'], ['As far from the joint as possible', 'জোড় থেকে যত দূরে সম্ভব'], ['It does not matter', 'কোনো ফারাক নেই']], a: 0,
            why: ['A node near the joint acts like a cap inside the tube, so the end does not crush or split.', 'জোড়ের কাছের গিঁট নলের ভেতরে ঢাকনার মতো কাজ করে, মাথা চ্যাপ্টা হয় না, চিরেও যায় না।'] },
          { type: 'learn', art: 'joint', text: ['Lashing, pegs and bolts each have a place. In the Workshop you can choose a joint for every connection and see how hard it works.', 'বাঁধন, গোঁজ আর বোল্ট, প্রত্যেকটার নিজের জায়গা আছে। কারখানায় প্রতিটা জোড়ের ধরন বেছে দেখতে পারবেন কোনটা কতটা চাপ নিচ্ছে।'] }
        ]
      },
      {
        id: 'u4l4', title: ['Unit check', 'ইউনিট যাচাই'],
        cards: [
          { type: 'choice', q: ['Your shelter post fails at the bottom after two monsoons. The most likely cause?', 'দুই বর্ষার পর আপনার ঘরের খুঁটি গোড়া থেকে নষ্ট হলো। সম্ভাব্য কারণ কী?'],
            opts: [['It stood on wet ground with no plinth', 'বেদি ছাড়া ভেজা মাটিতে দাঁড়িয়ে ছিল'], ['The bamboo was too wide', 'বাঁশটা বেশি মোটা ছিল'], ['The roof was too big', 'ছাদটা বেশি বড় ছিল']], a: 0,
            why: ['Wet feet rot bamboo. Good boots: lift it on a plinth.', 'ভেজা পা বাঁশ পচায়। ভালো জুতো: বেদিতে তুলুন।'] },
          { type: 'choice', q: ['A culm cracked from end to end while you fixed it. What went wrong?', 'লাগানোর সময় বাঁশ এক মাথা থেকে আরেক মাথা ফেটে গেল। কী ভুল হলো?'],
            opts: [['A nail was hammered in without drilling', 'ছিদ্র না করে পেরেক ঠোকা হয়েছে'], ['It was treated with borax', 'বোরাক্স দিয়ে শোধন করা হয়েছিল'], ['It was too old', 'বাঁশটা বেশি পুরোনো ছিল']], a: 0,
            why: ['Bamboo splits along the grain. Always drill, and stay close to a node.', 'বাঁশ আঁশ বরাবর চিরে যায়। সবসময় ড্রিল করুন, গিঁটের কাছে।'] },
          { type: 'choice', q: ['Which bamboo would you pick for the main beam of a deck?', 'মাচার প্রধান বিমের জন্য কোন বাঁশ নেবেন?'],
            opts: [['A thick-walled Borak or Petung', 'পুরু দেয়ালের বরাক বা পেটুং'], ['A slim Muli', 'সরু মুলি'], ['A shiny green 1-year culm', 'চকচকে সবুজ ১ বছরের বাঁশ']], a: 0,
            why: ['Big spans need big, mature, thick-walled culms.', 'বড় স্প্যানের জন্য মোটা, পাকা, পুরু দেয়ালের বাঁশ লাগে।'] },
          { type: 'finish' }
        ]
      }
    ]
  }
];

export const ALL_LESSONS = UNITS.flatMap(u => u.lessons.map(l => ({ ...l, unit: u.id })));
