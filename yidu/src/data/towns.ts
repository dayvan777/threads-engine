import { fold } from '@/lib/fold';
import { COUNTRIES, type CountryCode } from './countries';

/**
 * Міста, вокзали й летовища, які трапляються на квитках і в бронюваннях: так із рядка «Kraków MDA» виходить країна.
 * Рядок: назва українською, далі всі інші написання, після «=» коди летовищ IATA. Великі літери, значки й м'який знак
 * не мають значення (`fold`), тому схожих написань не повторюємо.
 * «~»: слово ще й щось звичайне («Nice», «Split») або ім'я («Софія»). Самого його замало, потрібне підтвердження поруч.
 * Дані з пам'яті й відкритих списків; коди звірено з OurAirports, країни з GeoNames.
 */
export type Land = CountryCode | 'UA';

const LINES: Record<Land, string> = {
  UA: `
Київ, Києва, Києві, Киев, Kyiv, Kiev, Kijow, Kiew, Kyjev, Kijev, Бориспіль, Борисполь, Boryspil = KBP IEV
Львів, Львова, Львові, Львов, Lviv, Lvov, Lwow, Lwiw, Lemberg, Lvova, Liov = LWO
Одеса, Одесса, Odesa, Odessa = ODS
Харків, Харкова, Харкові, Харьков, Kharkiv, Kharkov, Charkow, Charkiw, Charkov = HRK
Дніпро, Днепр, Dnipro, Dnepr, Дніпропетровськ = DNK
Запоріжжя, Запорожье, Zaporizhzhia, Zaporizhzhya, Zaporozhye, Zaporoze = OZH
Вінниця, Винница, Vinnytsia, Vinnitsa, Winnica, Winnyzja
Житомир, Zhytomyr, Zytomierz, Schytomyr
Хмельницький, Khmelnytskyi, Khmelnitsky, Chmielnicki
Тернопіль, Тернополь, Ternopil, Tarnopol
Івано-Франківськ, Ивано-Франковск, Ivano-Frankivsk, Ivano-Frankovsk, Iwano-Frankiwsk, Frankivsk = IFO
Чернівці, Черновцы, Chernivtsi, Czerniowce, Cernauti, Czernowitz, Tscherniwzi = CWC
Ужгород, Uzhhorod, Uzhgorod, Uzhorod, Uschhorod, Ungvar = UDJ
Мукачево, Мукачеве, Mukachevo, Mukacheve, Munkacs
Чоп, ~Chop, Csap
Берегове, Берегово, Berehove, Beregszasz
Хуст, Khust
Виноградів, Vynohradiv
Рахів, Rakhiv
Солотвино, Solotvyno
Луцьк, Lutsk, Luzk, ~Luck
Рівне, Ровно, Rivne, Riwne, Rowne, Rovno = RWN
Ковель, Kovel, Kowel
Ягодин, Yahodyn, Jahodyn, Jagodzin
Черкаси, Черкассы, Cherkasy, Cherkassy, Czerkasy = CKC
Полтава, Poltava, Poltawa = PLV
~Суми, ~Сумы, ~Sumy = UMY
Чернігів, Чернигов, Chernihiv, Chernigov, Czernihow
Кропивницький, Kropyvnytskyi = KGO
Кривий Ріг, Кривой Рог, Kryvyi Rih, Krivoy Rog = KWG
Миколаїв, Николаев, Mykolaiv, Nikolaev = NLV
Херсон, Kherson, Cherson = KHE
Краматорськ, Kramatorsk
Кременчук, Кременчуг, Kremenchuk
Біла Церква, Белая Церковь, Bila Tserkva
Умань, Uman
Бровари, Brovary
Стрий, Stryi, Stryj
Дрогобич, Drohobych
Трускавець, Truskavets, Truskawiec
Самбір, Самбор, Sambir
Шептицький, Червоноград, Chervonohrad, Sheptytskyi
Золочів, Zolochiv
Новояворівськ, Novoiavorivsk, Novoyavorivsk
Яворів, Yavoriv
Мостиська, Mostyska, Mosciska
Рава-Руська, Rava-Ruska, Rawa Ruska
Краковець, Krakovets, Krakowiec
Шегині, Shehyni, Szeginie
Порубне, Porubne
Коломия, Kolomyia, Kolomyja
Калуш, Kalush
Яремче, Yaremche
Буковель, Bukovel
Кам'янець-Подільський, Каменец-Подольский, Kamianets-Podilskyi
Могилів-Подільський, Mohyliv-Podilskyi
Бердичів, Berdychiv
Коростень, Korosten
Шепетівка, Shepetivka
Дубно, Dubno
Здолбунів, Zdolbuniv
Козятин, Koziatyn
Жмеринка, Zhmerynka
Ізмаїл, Измаил, Izmail
Рені, Reni
Болград, Bolhrad
Павлоград, Pavlohrad`,
  PL: `
Варшава, Warszawa, Warsaw, Warschau, Varsava, Varso, Varsovia, Modlin = WAW WMI
Краків, Краков, Krakow, Krakowa, Krakowie, Cracow, Krakau, Krakko, Cracovia, Balice = KRK
Катовіце, Katowice, Kattowitz, Katovice, Pyrzowice = KTW
Вроцлав, Wroclaw, Breslau, Vratislav = WRO
Познань, Poznan, Posen = POZ
Гданськ, Gdansk, Danzig = GDN
Гдиня, Gdynia
Сопот, Sopot
Щецин, Szczecin, Stettin = SZZ
Люблін, Lublin = LUZ
Жешув, Ряшів, Rzeszow = RZE
Лодзь, Lodz = LCJ
Бидгощ, Bydgoszcz = BZG
Білосток, Белосток, Bialystok
Перемишль, Пшемысль, Przemysl, Premysl
Хелм, ~Холм, Chelm
Медика, Medyka
Корчова, Korczowa
Дорогуськ, Dorohusk
Гребенне, Hrebenne
Замостя, Замосць, Zamosc
~Ярослав, ~Jaroslaw
Тарнів, Тарнув, Tarnow
Новий Сонч, Nowy Sacz
Закопане, Zakopane
Кросно, Krosno
Сянок, Sanok
Мелець, Mielec
Сталева Воля, Stalowa Wola
Кельці, Кельце, Kielce
Радом, Radom = RDO
Ченстохова, Czestochowa
Глівіце, Gliwice
Забже, Zabrze
Сосновець, Sosnowiec
Бельсько-Бяла, Bielsko-Biala
Рибник, Rybnik
Тихи, Tychy
Освенцим, Oswiecim
Ополе, Opole
Легниця, Legnica
Валбжих, Walbrzych
Єленя-Гура, Jelenia Gora
Карпач, Karpacz
Зелена Гура, Zielona Gora = IEG
Гожув, Gorzow
Згожелець, Zgorzelec
Слубіце, Slubice
Свіноуйсьце, Swinoujscie
Колобжег, Kolobrzeg
Кошалін, Koszalin
Слупськ, Slupsk
Устка, Ustka
Ельблонг, Elblag
Мальборк, Malbork
Торунь, Torun
Влоцлавек, Wloclawek
Плоцьк, Plock
Ольштин, Olsztyn = SZY
Сувалки, Suwalki
Ломжа, Lomza
Седльце, Siedlce
Бяла-Подляська, Biala Podlaska
Пулави, Pulawy
Каліш, Kalisz
Конін, Konin
Гнєзно, Gniezno
Пйотркув, Piotrkow
Ясло, Jaslo
Дембиця, Debica
Криниця-Здруй, Krynica
~Величка, Wieliczka
Устшики-Дольні, Ustrzyki Dolne`,
  DE: `
Берлін, Berlin = BER
Мюнхен, Munchen, Muenchen, Munich, Monachium, Mnichov = MUC
Меммінген, Memmingen = FMM
Франкфурт, Frankfurt, ~Hahn = FRA HHN
Гамбург, Hamburg = HAM
Кельн, Koln, Koeln, Cologne, ~Kolonia = CGN
Бонн, Bonn
Дюссельдорф, Dusseldorf, Duesseldorf, Weeze = DUS NRN
Дортмунд, Dortmund = DTM
~Ессен, ~Essen
Бохум, Bochum
Дуйсбург, Duisburg
Вупперталь, Wuppertal
Білефельд, Bielefeld
Гельзенкірхен, Gelsenkirchen
Крефельд, Krefeld
Менхенгладбах, Monchengladbach
Штутгарт, Stuttgart = STR
Нюрнберг, Nurnberg, Nuernberg, Nuremberg, Norymberga, Norimberk = NUE
Ганновер, Hannover, Hanover = HAJ
Лейпциг, Leipzig, Lipsk, Lipsko = LEJ
Дрезден, Dresden, Drezno, Drazdany = DRS
Бремен, Bremen, Brema = BRE
Карлсруе, Karlsruhe = FKB
Баден-Баден, Baden-Baden
Мангейм, Mannheim
Гейдельберг, Heidelberg
Фрайбург, Freiburg
Ульм, Ulm
Аугсбург, Augsburg
Регенсбург, Regensburg
Пассау, Passau
Вюрцбург, Wurzburg, Wuerzburg
Кассель, Kassel = KSF
Ерфурт, Erfurt = ERF
Магдебург, Magdeburg
~Галле, ~Halle
Хемніц, Chemnitz
Герліц, Gorlitz, Goerlitz
Котбус, Cottbus
Потсдам, Potsdam
Росток, Rostock = RLG
Любек, Lubeck, Luebeck = LBC
Кіль, Kiel
Оснабрюк, Osnabruck, Osnabrueck
Мюнстер, Munster, Muenster = FMO
Падерборн, Paderborn = PAD
Саарбрюккен, Saarbrucken, Saarbruecken = SCN
Трір, Trier
Майнц, Mainz
Вісбаден, Wiesbaden
Дармштадт, Darmstadt
Аахен, Aachen, Akwizgran
Брауншвейг, Braunschweig
Вольфсбург, Wolfsburg
Геттінген, Gottingen, Goettingen
Інгольштадт, Ingolstadt
Розенгайм, Rosenheim
Фрідріхсгафен, Friedrichshafen = FDH
Кобленц, Koblenz`,
  CZ: `
Прага, Празі, Праги, Praha, Prague, Prag, Praga, Prahy = PRG
Брно, Brno, Brunn, Bruenn = BRQ
Острава, Ostrava = OSR
Пльзень, Plzen, Pilsen, Pilzno
Оломоуц, Olomouc
Ліберець, Liberec
Пардубиці, Pardubice = PED
Градець-Кралове, Hradec Kralove
Чеські Будейовиці, Ceske Budejovice
Чеський Крумлов, Cesky Krumlov
Чеський Тешин, Cesky Tesin
Карлові Вари, Karlovy Vary, Karlsbad = KLV
Маріанські Лазні, Marianske Lazne
Усті-над-Лабем, Usti nad Labem
Злін, Zlin
Їглава, Jihlava
Хеб, Cheb
Теплиці, Teplice
Млада-Болеслав, Mlada Boleslav
Зноймо, Znojmo
Кладно, Kladno
Пршеров, Prerov
Богумін, Bohumin`,
  SK: `
Братислава, Bratislava, Pressburg, Pozsony = BTS
Кошиці, Кошице, Kosice, ~Kassa, Koszyce = KSC
Пряшів, Прешов, Presov
Жиліна, Zilina = ILZ
Попрад, Poprad, Tatry = TAT
Нітра, Nitra
Трнава, Trnava
Тренчин, Trencin
Банська-Бистриця, Banska Bystrica, Sliac = SLD
Михайлівці, Михаловце, Michalovce
Вишнє Нємецьке, Vysne Nemecke
Гуменне, Humenne
Свидник, Svidnik
Бардіїв, Bardejov
Зволен, Zvolen
Ружомберок, Ruzomberok
Ліптовський Мікулаш, Liptovsky Mikulas
П'єштяни, Piestany = PZY
Чієрна-над-Тисою, Cierna nad Tisou`,
  HU: `
Будапешт, Budapest, Budapeszt, Budapesta = BUD
Дебрецен, Debrecen = DEB
Ньїредьгаза, Nyiregyhaza
Захонь, Zahony
Мішкольц, Miskolc
Сегед, Szeged
~Печ, Pecs
Дьєр, Gyor
Секешфегервар, Szekesfehervar
Кечкемет, Kecskemet
Егер, Eger
Сольнок, Szolnok
Шопрон, Sopron
Гевіз, Heviz, Balaton = SOB
Сомбатгей, Szombathely
Кішварда, Kisvarda
Шіофок, Siofok`,
  RO: `
Бухарест, Bucuresti, Bucharest, Bukarest, Bukareszt, Bukurest, Otopeni = OTP BBU
Клуж-Напока, Cluj-Napoca, Cluj, Kolozsvar = CLJ
Ясси, Iasi, Jassy, Jassi = IAS
Сучава, Suceava = SCV
Тімішоара, Timisoara, Temesvar = TSR
Сібіу, Sibiu = SBZ
Брашов, Brasov = GHV
Констанца, Constanta = CND
Орадя, Oradea = OMR
Бая-Маре, Baia Mare = BAY
Сату-Маре, Satu Mare = SUJ
Сігет, Sighetu Marmatiei, Sighet
Бакеу, Bacau = BCM
Галац, Galati
Браїла, Braila
Плоєшті, Ploiesti
~Крайова, Craiova = CRA
Пітешті, Pitesti
Арад, Arad = ARW
Тиргу-Муреш, Targu Mures = TGM
Ботошані, Botosani
Тульча, Tulcea = TCE
Сірет, Siret
Радівці, Radauti
Фокшани, Focsani
Алба-Юлія, Alba Iulia`,
  MD: `
Кишинів, Кишинев, Chisinau, Kishinev, Kisinev, Kiszyniow, Kischinau, Chisinev = RMO KIV
Бєльці, Бельцы, Balti, Beltsy
Тирасполь, Tiraspol
Бендери, Bender, Tighina
~Сорока, Soroca
Отач, ~Атаки, Otaci
Унгени, Ungheni
Комрат, Comrat
Кагул, Cahul
Оргіїв, Оргеев, Orhei
Паланка, Palanca
Єдинці, Единцы, Edinet
Бричани, Briceni
Окниця, Ocnita`,
  AT: `
Відень, Відня, Відні, Вена, Wien, Vienna, Viden, Wieden, Becs, Viena, Schwechat = VIE
Зальцбург, Salzburg = SZG
Інсбрук, Innsbruck = INN
Грац, Graz = GRZ
Лінц, Linz = LNZ
Клагенфурт, Klagenfurt = KLU
Філлах, Villach
Брегенц, Bregenz
Дорнбірн, Dornbirn
Вельс, Wels
Штайр, Steyr
Санкт-Пельтен, Sankt Polten, St Polten
Вінер-Нойштадт, Wiener Neustadt
Целль-ам-Зе, Zell am See`,
  IT: `
Рим, Roma, Rome, Rzym, Rim, ~Rom, Fiumicino, Ciampino = FCO CIA
Мілан, Milano, Mailand, Mediolan, ~Milan, Malpensa, Linate = MXP LIN
Бергамо, Bergamo, Orio al Serio = BGY
Венеція, Venezia, Venice, Venedig, Wenecja, Benatky, Venetia, Mestre = VCE
Тревізо, Treviso = TSF
Неаполь, Napoli, Naples, Neapel, Neapol = NAP
Болонья, Bologna, Bolonia = BLQ
Флоренція, Firenze, ~Florence, Florenz, Florencja = FLR
Піза, Pisa = PSA
Турин, Torino, Turin, Turyn = TRN
Генуя, Genova, Genoa, Genua = GOA
Верона, Verona = VRN
Падуя, Padova, Padua
Брешія, Brescia
Барі, Bari = BRI
Бріндізі, Brindisi = BDS
Лечче, Lecce
Палермо, Palermo = PMO
Трапані, Trapani = TPS
Катанія, Catania = CTA
Кальярі, Cagliari = CAG
Альгеро, Alghero = AHO
Ольбія, Olbia = OLB
Трієст, Trieste, Triest, Terst, Trst = TRS
Ріміні, Rimini = RMI
Анкона, Ancona = AOI
Пескара, Pescara = PSR
Перуджа, Perugia = PEG
Ламеція-Терме, Lamezia = SUF
Реджо-ді-Калабрія, Reggio Calabria, Reggio di Calabria = REG
Реджо-Емілія, Reggio Emilia, Reggio nell Emilia
Салерно, Salerno
Казерта, Caserta
Модена, Modena
Парма, Parma = PMF
Феррара, Ferrara
Равенна, Ravenna
Форлі, Forli
Віченца, Vicenza
Удіне, Udine
Больцано, Bolzano
Тренто, Trento
П'яченца, Piacenza
Кремона, Cremona
~Комо, ~Como
Лукка, Lucca
Сієна, Siena
Фоджа, Foggia
Таранто, Taranto
Мессіна, Messina
Сіракузи, Siracusa`,
  ES: `
Мадрид, Madrid, Madryt, Barajas = MAD
Барселона, Barcelona = BCN
Жирона, Girona = GRO
Реус, Reus = REU
Валенсія, Valencia = VLC
Аліканте, Alicante = ALC
Малага, Malaga = AGP
Севілья, Sevilla, Seville, Sewilla = SVQ
Пальма, Palma, Mallorca, Majorca, Майорка = PMI
Ібіца, Ibiza = IBZ
Менорка, Menorca, Mahon = MAH
Сарагоса, Zaragoza = ZAZ
Більбао, Bilbao = BIO
~Сантандер, ~Santander = SDR
Сан-Себастьян, San Sebastian = EAS
Мурсія, Murcia = RMU
Альмерія, Almeria = LEI
Гранада, Granada = GRX
Кордова, Cordoba
Кадіс, Cadiz
Херес, Jerez = XRY
Сантьяго-де-Компостела, Santiago de Compostela = SCQ
Ла-Корунья, La Coruna, A Coruna = LCG
Віго, Vigo = VGO
Овʼєдо, Oviedo, Asturias = OVD
Вальядолід, Valladolid = VLL
Кастельйон, Castellon = CDT
Тенерифе, Tenerife = TFS TFN
Гран-Канарія, Gran Canaria, Las Palmas = LPA
Лансароте, Lanzarote = ACE
Фуертевентура, Fuerteventura = FUE
Бенідорм, Benidorm
Торревʼєха, Torrevieja
Салоу, Salou
Льорет-де-Мар, Lloret de Mar
Марбелья, Marbella
Ельче, Elche`,
  FR: `
Париж, Paris, Paryz, Orly, Disneyland Paris = CDG ORY
Бове, Beauvais = BVA
Ніцца, ~Nice, Nizza, Nicea = NCE
Ліон, Lyon = LYS
Марсель, Marseille, Marsylia = MRS
Тулуза, Toulouse, Tuluza = TLS
Бордо, Bordeaux = BOD
Нант, Nantes = NTE
Лілль, Lille = LIL
Страсбург, Strasbourg, Strasburg, Strassburg = SXB
Мюлуз, Mulhouse = MLH
Монпельє, Montpellier = MPL
Гренобль, Grenoble = GNB
Діжон, Dijon
Реймс, Reims
Мец, Metz
Нансі, ~Nancy
Канни, Cannes
Антіб, Antibes
Авіньйон, Avignon
~Нім, Nimes = FNI
Екс-ан-Прованс, Aix-en-Provence
Ренн, Rennes = RNS
~Тур, ~Tours
Аннесі, Annecy
Шамоні, Chamonix
Аяччо, Ajaccio = AJA
Бастія, Bastia = BIA
Біарріц, Biarritz = BIQ
Каркассон, Carcassonne = CCF
Перпіньян, Perpignan = PGF
Лурд, Lourdes = LDE`,
  BG: `
~Софія, ~Sofia, ~Sofie = SOF
Варна, Varna, Warna = VAR
Бургас, Burgas, Bourgas = BOJ
Пловдив, Plovdiv, Plowdiw = PDV
Русе, Ruse, Rousse
Велико-Тирново, Veliko Tarnovo
Стара-Загора, Stara Zagora
Банско, Bansko
Сонячний Берег, Солнечный Берег, Sunny Beach, Slanchev Bryag, Slantchev Brjag
Золоті Піски, Золотые Пески, Golden Sands, Zlatni Pyasatsi
Несебр, Nessebar, Nesebar
Созополь, Sozopol
Поморіє, Pomorie
Албена, Albena
Балчик, Balchik
Плевен, Pleven`,
  GR: `
Афіни, Athina, Athens, Athen, Ateny, Atena, Atheny = ATH
Салоніки, Thessaloniki, Salonica, Saloniki, Salonic, Solun = SKG
Іракліон, Heraklion, Iraklion, Iraklio, Крит, Crete, Kreta = HER
Ханья, Chania, ~Hania = CHQ
Родос, Rodos, Rhodes, Rhodos = RHO
~Кос, ~Kos = KGS
Корфу, Corfu, Korfu, Kerkyra = CFU
Закінф, Закинтос, Zakynthos, Zakintos, Zante = ZTH
Санторіні, Santorini, Thira = JTR
Міконос, Mykonos = JMK
Каламата, Kalamata = KLX
Превеза, Preveza, Lefkada = PVK
Кефалонія, Kefalonia, Cephalonia = EFL
Кавала, Kavala = KVA
~Волос, Volos = VOL
Патри, Patras, Patra
Скіатос, Skiathos = JSI
Янніна, Ioannina = IOA
Паралія, Paralia
Катеріні, Katerini
Халкідіки, Halkidiki, Chalkidiki`,
  HR: `
Загреб, Zagreb, Zahreb, Zagrzeb = ZAG
Спліт, ~Split = SPU
Дубровник, Dubrovnik = DBV
Задар, Zadar = ZAD
Пула, Pula = PUY
Рієка, Rijeka = RJK
Осієк, Osijek = OSI
Шибеник, Sibenik
Пореч, Porec
Ровінь, Rovinj
Макарська, Makarska
Трогір, Trogir
Опатія, Opatija`,
  NL: `
Амстердам, Amsterdam, Schiphol = AMS
Ейндговен, Ейндховен, Eindhoven = EIN
Роттердам, Rotterdam = RTM
Гаага, Den Haag, The Hague, Haga
Утрехт, Utrecht
Гронінген, Groningen = GRQ
Маастрихт, Maastricht = MST
Арнем, Arnhem
Неймеген, Nijmegen
Бреда, Breda
Тілбург, Tilburg
Венло, Venlo
Енсхеде, Enschede
Гертогенбос, Hertogenbosch, Den Bosch`,
  BE: `
Брюссель, Bruxelles, Brussels, Brussel, Bruksela, Brusel, Zaventem = BRU
Шарлеруа, Charleroi = CRL
Антверпен, Antwerpen, Antwerp, Anvers = ANR
Гент, Gent, Ghent
Брюгге, Brugge, Bruges
Льєж, Liege = LGG
Остенде, Oostende, Ostend = OST
Левен, Leuven, Louvain
Намюр, Namur`,
  PT: `
Лісабон, Lisboa, Lisbon, Lissabon, Lizbona, Lisabona = LIS
~Порту, ~Porto, ~Порто, Oporto = OPO
Фару, Фаро, Faro = FAO
Мадейра, Funchal, Фуншал, Madeira = FNC
Понта-Делгада, Ponta Delgada = PDL
Терсейра, Terceira = TER
Коїмбра, Coimbra
Брага, Braga
Авейру, Aveiro
Албуфейра, Albufeira`,
  CH: `
Цюрих, Zurich, Zuerich, Zurych, Curych = ZRH
Женева, Geneve, Geneva, Genf, Genewa, Zeneva = GVA
Базель, Basel, Bazylea = BSL EAP
Берн, Bern, Berne = BRN
Лозанна, Lausanne
Люцерн, Luzern, Lucerne
Лугано, Lugano = LUG
Вінтертур, Winterthur
Санкт-Галлен, St Gallen, Sankt Gallen = ACH
Церматт, Zermatt
Інтерлакен, Interlaken`,
  LT: `
Вільнюс, Vilnius, Wilno, Wilna = VNO
Каунас, Kaunas, Kowno = KUN
Клайпеда, Klaipeda
Паланга, Palanga = PLQ
Шяуляй, Siauliai
Паневежис, Panevezys
Маріямполе, Marijampole`,
  LV: `
Рига, Riga, Ryga = RIX
Даугавпілс, Daugavpils
Юрмала, Jurmala
Лієпая, Liepaja`,
  EE: `
Таллінн, Таллин, Tallinn, Tallin = TLL
Тарту, Tartu = TAY
Пярну, Parnu
Нарва, Narva`,
  SI: `
Любляна, Ljubljana, Lublana, Lublan, Laibach = LJU
Марибор, Maribor = MBX
Копер, Koper
Целє, Celje
Крань, Kranj
Блед, ~Bled
Порторож, Portoroz = POW
Кранська-Гора, Kranjska Gora`,
  DK: `
Копенгаген, Kobenhavn, Copenhagen, Kopenhagen, Kopenhaga, Kodan, Kastrup = CPH
Біллунн, Billund = BLL
Орхус, Aarhus, Arhus = AAR
Ольборг, Aalborg = AAL
Оденсе, Odense
Есбʼєрг, Esbjerg = EBJ`,
  SE: `
Стокгольм, Stockholm, Sztokholm, Arlanda, Skavsta = ARN BMA NYO
Вестерос, Vasteras = VST
Гетеборг, Goteborg, Gothenburg, Goeteborg = GOT
Мальме, Malmo, Malmoe = MMX
Уппсала, Uppsala
Лінчепінг, Linkoping = LPI
Нючепінг, Nykoping
Карлскруна, Karlskrona
Істад, Ystad
Треллеборг, Trelleborg
Гельсінгборг, Helsingborg
Векше, Vaxjo = VXO
Умео, Umea = UME
Лулео, Lulea = LLA`,
  NO: `
Осло, Oslo, Gardermoen = OSL
Саннефіорд, Sandefjord, Torp = TRF
Берген, Bergen = BGO
Тронгейм, Trondheim = TRD
Ставангер, Stavanger = SVG
Тромсе, Tromso = TOS
Буде, Bodo = BOO
Олесунн, Alesund = AES
Крістіансанн, Kristiansand = KRS
Гаугесунн, Haugesund = HAU`,
  FI: `
Гельсінкі, Хельсінкі, Helsinki, Helsingfors, Vantaa = HEL
Тампере, Tampere = TMP
Турку, Turku = TKU
Оулу, Oulu = OUL
Рованіємі, Rovaniemi = RVN
Лаппеенранта, Lappeenranta = LPP
Вааса, Vaasa = VAA
Лахті, Lahti
Кіттіля, Kittila = KTT`,
  IS: `
Рейкʼявік, Рейкьявик, Reykjavik, Keflavik, Кефлавік = KEF RKV
Акурейрі, Akureyri = AEY`,
  LU: `
Люксембург, Luxembourg, Luxemburg, Luksemburg, Lucemburk, Findel = LUX`,
  MT: `
Валлетта, Валетта, Valletta, Luqa = MLA
Сліма, Sliema
Сент-Джуліанс, St Julian's, Saint Julian's, San Giljan
Буджибба, Bugibba
Меллієха, Mellieha`,
  LI: `
Вадуц, Vaduz
Шаан, Schaan`,
  CY: `
Нікосія, Nicosia, Lefkosia
Ларнака, Larnaca, Larnaka = LCA
Пафос, Paphos, Pafos = PFO
Лімасол, Лимассол, Limassol, Lemesos
Айя-Напа, Ayia Napa, Agia Napa
Протарас, Protaras`,
  IE: `
Дублін, Dublin = DUB
Корк, ~Cork = ORK
Шеннон, ~Shannon = SNN
Голвей, Galway
Лімерик, Limerick
Керрі, ~Kerry = KIR
Нок, ~Knock = NOC
Вотерфорд, Waterford`,
  GB: `
Лондон, London, Londyn, Londra, Heathrow, Gatwick, Stansted, Luton, Southend = LHR LGW STN LTN LCY SEN
Манчестер, Manchester = MAN
Ліверпуль, Liverpool = LPL
Бірмінгем, Birmingham = BHX
Единбург, Edinburgh, Edynburg = EDI
Глазго, Glasgow, Prestwick = GLA PIK
Бристоль, Bristol = BRS
Ньюкасл, Newcastle = NCL
Лідс, Leeds = LBA
Белфаст, Belfast = BFS BHD
Ноттінгем, Nottingham, East Midlands = EMA
Кардіфф, Cardiff = CWL
Абердин, Aberdeen = ABZ
Шеффілд, Sheffield
Оксфорд, Oxford
Кембридж, Cambridge
Борнмут, Bournemouth = BOH
Саутгемптон, Southampton = SOU
Ексетер, Exeter = EXT`,
  TR: `
Стамбул, Istanbul, Stambul, Sabiha Gokcen = IST SAW
Анкара, Ankara = ESB
Анталія, Анталья, Antalya = AYT
Аланія, Аланья, Alanya, Gazipasa = GZP
Бодрум, Bodrum = BJV
Даламан, Dalaman = DLM
Мармарис, Marmaris
Фетхіє, Fethiye
Ізмір, Izmir = ADB
Кемер, Kemer
Белек, Belek
Сіде, ~Side
Кушадаси, Kusadasi
Трабзон, Trabzon = TZX
Адана, Adana = COV
Кайсері, Kayseri, Cappadocia = ASR`,
  RS: `
Белград, Beograd, Belgrade, Belgrad, Belehrad = BEG
Ніш, ~Nis = INI
Нові-Сад, Novi Sad
Суботиця, Subotica
Крагуєваць, Kragujevac`,
  ME: `
Подгориця, Podgorica = TGD
Тіват, Tivat = TIV
Будва, Budva
~Бар, ~Bar
Котор, Kotor
Герцег-Нові, Herceg Novi
Ульцинь, Ulcinj
Петровац, Petrovac
Сутоморе, Sutomore`,
  AL: `
Тирана, Tirana, Tirane = TIA
Дуррес, Durres
Вльора, Vlore, Vlora
Саранда, Sarande, Saranda
Шкодер, Shkoder
Ксаміль, Ksamil`,
  MK: `
Скоп'є, Skopje, Skopie = SKP
Охрид, Ohrid = OHD
Бітола, Bitola`,
  BA: `
Сараєво, Sarajevo, Sarajewo = SJJ
Мостар, Mostar = OMO
Баня-Лука, Banja Luka = BNX
Тузла, Tuzla = TZL
Неум, Neum
Меджугор'є, Medjugorje, Medugorje`,
  GE: `
Тбілісі, Tbilisi, Tbilissi, Tiflis = TBS
Батумі, Batumi = BUS
Кутаїсі, Kutaisi = KUT
Гудаурі, Gudauri
Боржомі, Borjomi
Кобулеті, Kobuleti
Казбегі, Степанцмінда, Stepantsminda, Kazbegi`,
};

export type TownName = { /** Після `fold`. */ key: string; /** Слово звичайне, потрібне підтвердження. */ soft: boolean };
export type Town = { land: Land; /** Українською, для екрана. */ name: string; names: TownName[]; codes: string[] };

const read = (land: Land, line: string): Town => {
  const [names, codes = ''] = line.split(' = ');
  const list = names.split(', ');
  const keys = new Map<string, boolean>();
  for (const name of list) if (!keys.has(fold(name))) keys.set(fold(name), name.startsWith('~'));
  return {
    land,
    name: list[0].replace('~', ''),
    names: [...keys].map(([key, soft]) => ({ key, soft })),
    codes: codes.split(' ').filter(Boolean),
  };
};

export const TOWNS: readonly Town[] = (Object.keys(LINES) as Land[]).flatMap((land) =>
  LINES[land]
    .trim()
    .split('\n')
    .map((line) => read(land, line)),
);

/** Назви країн, як їх пишуть в адресі готелю й на квитку: українською, російською, англійською й мовами сусідів. */
const ALSO: Record<Land, string> = {
  UA: 'Україна, Украина, Ukraine, Ukraina, Ukrajina, Ukrajna, Ucraina, Ucrania',
  PL: 'Польша, Polska, Polen, Polsko, Lengyelorszag, Polonia, Pologne',
  RO: 'Румыния, Rumunia, Rumunsko, Rumanien, Romania, Roumanie, Rumania',
  HU: 'Венгрия, Wegry, Madarsko, Ungarn, Magyarorszag, Ungaria, Ungheria, Hungria, Hongrie',
  SK: 'Словакия, Slowacja, Slovensko, Slovenska republika, Slowakei, Szlovakia, Slovacia, Slovacchia',
  DE: 'Германия, Deutschland, Niemcy, Nemecko, Nemetorszag, Germania, Allemagne, Alemania',
  CZ: 'Чеська Республіка, Чешская Республика, Czech Republic, Czechy, Cesko, Ceska republika, Tschechien, Csehorszag, Cehia, Chequia',
  AT: 'Osterreich, Oesterreich, Rakousko, Rakusko, Ausztria, Autriche',
  IT: 'Italia, Wlochy, Italie, Taliansko, Italien, Olaszorszag',
  ES: 'Espana, Hiszpania, Spanelsko, Spanielsko, Spanien, Spanyolorszag, Spania, Spagna, Espagne',
  FR: 'Francja, Francie, Francuzsko, Frankreich, Franciaorszag, Franta, Francia',
  BG: 'Bulgarien, Bulharsko, Bulgarie',
  GR: 'Греция, Grecja, Recko, Grecko, Griechenland, Gorogorszag, Grecia, Hellas',
  HR: 'Chorwacja, Chorvatsko, Kroatien, Horvatorszag, Croatia, Hrvatska, Croazia',
  NL: 'Нидерланды, Голландія, Голландия, The Netherlands, Holandia, Nizozemsko, Holandsko, Niederlande, Nederland, Holland, Olanda',
  BE: 'Belgia, Belgie, Belgicko, Belgien, Belgique',
  PT: 'Portugalia, Portugalsko, Portugalia',
  CH: 'Швейцария, Szwajcaria, Svycarsko, Svajciarsko, Schweiz, Svajc, Elvetia, Svizzera, Suisse, Suiza',
  LT: 'Litwa, Litva, Litauen, Lietuva',
  LV: 'Lotwa, Lotyssko, Lettland, Latvija',
  EE: 'Эстония, Estonsko, Estland, Eesti',
  SI: 'Slowenia, Slovinsko, Slowenien, Slovenija',
  DK: 'Дания, Dania, Dansko, Danemark, Danmark',
  SE: 'Швеция, Szwecja, Svedsko, Schweden, Sverige',
  NO: 'Norwegia, Norsko, Norwegen, Norge',
  FI: 'Финляндия, Finlandia, Finsko, Finnland, Suomi',
  IS: 'Исландия, Islandia, Island',
  LU: 'Luksemburg, Lucembursko, Luxemburg',
  MT: 'Malte',
  LI: '',
  MD: 'Молдавия, Moldawia, Moldavsko, Moldau, Moldavia, Republica Moldova',
  CY: 'Кипр, Cypr, Kypr, Cyprus, Zypern, Cipro',
  IE: 'Ирландия, Irlandia, Irsko, Irland, Irlanda',
  GB: 'Великобританія, Великобритания, Англія, Great Britain, England, Scotland, Wielka Brytania, Velka Britanie, Vereinigtes Konigreich, Grossbritannien, Anglia, UK',
  TR: 'Турция, Turkey, Turcja, Turecko, Turkei, Turcia, Turchia',
  RS: 'Сербия, Srbsko, Serbien, Srbija',
  ME: 'Черногория, Czarnogora, Cerna Hora, Cierna Hora, Crna Gora',
  AL: 'Албания, Albanien, Shqiperi',
  MK: 'Македонія, Македония, Macedonia, Macedonia Polnocna, Severni Makedonie, Nordmazedonien',
  BA: 'Боснія, Босния, Bosnia, Bosna a Hercegovina, Bosna i Hercegovina, Bosnien',
  GE: 'Грузия, Gruzja, Gruzie, Gruzinsko, Georgien, Sakartvelo',
};

export const LAND_NAMES: ReadonlyMap<string, Land> = new Map([
  ...COUNTRIES.flatMap((c) => [[fold(c.name), c.code] as const, [fold(c.en), c.code] as const]),
  ...(Object.keys(ALSO) as Land[]).flatMap((land) =>
    ALSO[land]
      .split(', ')
      .filter(Boolean)
      .map((name) => [fold(name), land] as const),
  ),
]);

export { fold } from '@/lib/fold';
