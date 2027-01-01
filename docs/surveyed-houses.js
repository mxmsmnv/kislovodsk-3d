// Фасады, сверенные по уличным панорамам Яндекс Карт 2025 года.
// edge — стена с подъездами, also — другие стены с тем же рисунком окон и балконов.
// brick — отдельные балконы, ribbon — сплошные лоджии.
export const surveyedHouses={
 // Тельмана 25.
 2411:{style:'brick',edge:0,also:[2,4,6],wall:'#c6b18f',parapet:'#8a5f4c',plinth:'#9b8b73'},
 // Крупской 7: бледно-зелёный дом с балконами вдоль длинных стен.
 3267:{style:'brick',edge:0,also:[2,3],wall:'#b3bda9',parapet:'#c9cec4',plinth:'#8d9488'},
 // Жуковского 8: серая облицовка первого этажа.
 226:{style:'brick',edge:1,also:[10],wall:'#c3b18b',parapet:'#a3664f',plinth:'#62666b',bands:[[0,0,'#7b8085']]},
 // Жуковского 35: охристые ребристые ограждения лоджий.
 233:{style:'ribbon',edge:1,also:[3],wall:'#b08a5d',parapet:'#c39a68',plinth:'#8c6d4b',ribs:'#9a784f'},
 // Розы Люксембург 8.
 202:{style:'brick',edge:0,also:[3,5],wall:'#dcc998',parapet:'#e9e2cf',plinth:'#a89b7c'},
 // Крутая дорога 14: светлые секции над гаражами.
 216:{wall:'#d6d8d3',parapet:'#e6e5de'},
 223:{wall:'#d6d8d3',parapet:'#e6e5de'},
 // Андрея Губина 18 и 20: лоджии лентами, терракотовый цоколь.
 117:{style:'ribbon',edge:0,also:[2],wall:'#cfcec8',parapet:'#dedcd4',plinth:'#a65a44'},
 124:{style:'ribbon',edge:1,also:[3],wall:'#c6c4bc',parapet:'#dad8cf',plinth:'#a65a44'},
 // Куйбышева 53: девять этажей из серых панелей за Сбербанком.
 125:{style:'panel',edge:3,also:[1],wall:'#aba79b',parapet:'#8f8475',plinth:'#827e74'},
 // Андрея Губина 19 и 37.
 2409:{style:'brick',edge:5,also:[3,1,7],wall:'#a79d89',parapet:'#cdc8bb',plinth:'#827a6b'},
 2468:{style:'brick',edge:4,also:[2],wall:'#a8967f',parapet:'#8a6450',plinth:'#7c7062'},
 // Кутузова 28 и Линейная 31: желтоватый кирпич.
 257:{style:'brick',edge:2,also:[0],wall:'#bdaa80',parapet:'#d8d2c2',plinth:'#a8624e'},
 135:{style:'brick',edge:2,also:[0],wall:'#b59e76',parapet:'#dcd6c8',plinth:'#8f7c60'},
 // 8 Марта 1.
 2339:{style:'panel',edge:2,also:[0],wall:'#9a9690',parapet:'#cfcac0',plinth:'#73737a'},
 // Катыхина 147.
 1362:{style:'brick',edge:1,also:[3],wall:'#d2bd98',parapet:'#e0d8c6',plinth:'#a3947b'},
}
