/* JUN TRADE / first playable; original code, integer JPY settlement.
   No feed, no real-money exchange, no keys or orders outside the game. */
(function(g,f){'use strict';const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else g.JunTrade=a})(globalThis,function(){
'use strict';
const tapeAPI=(function(){
'use strict';
const C=['USD','EUR','GBP','AUD','NZD','CAD','CHF','SGD','JPY'], I=['世界株','日本株','信用ストレス','原油','地域通貨','変動性','金','米10年債利回り'];
const REG=[["AL",1990,4,"eur",98,-96,-280,null,null,null,null,null],["AL",1994,1,"eur",96,83,129,850,226,78,-73,-20],["AL",1997,2,"eur",78,-116,91,127,332,206,425,11],["DZ",1988,2,"mea",-7,-10,44,74,59,93,220,286],["DZ",1990,1,"mea",44,8,-12,93,167,259,177,1062],["DZ",1994,2,"mea",-21,-9,38,205,290,298,502,360],["AO",1988,4,"afr",41,61,0,null,null,null,0,0],["AO",1991,2,"afr",-35,10,-58,null,838,2995,842,null],["AO",1996,2,"afr",150,135,73,26665,41451,2192,null,789],["AO",2015,2,"afr",47,8,-2,73,94,307,221,363],["AR",1975,2,"lat",55,0,-20,null,null,null,null,2827],["AR",1980,1,"lat",102,15,-52,null,null,null,395,1396],["AR",1981,2,"lat",15,-52,-7,null,null,null,1396,null],["AR",1982,4,"lat",-52,-7,43,null,null,null,null,null],["AR",1987,2,"lat",62,27,-11,null,null,null,1274,null],["AR",1989,1,"lat",-11,-72,-25,null,null,null,null,null],["AR",1995,1,"lat",58,-28,55,null,null,null,1,0],["AR",2001,5,"lat",-8,-44,-109,null,null,null,0,2065],["AR",2002,2,"lat",-44,-109,88,null,null,null,2065,-53],["AR",2013,2,"lat",-10,24,-25,null,null,null,203,479],["AR",2014,4,"lat",24,-25,27,null,null,null,479,143],["AM",1994,1,"eur",-88,54,69,null,33738,1760,null,406],["AZ",1995,1,"eur",-197,-118,13,16622,4118,198,1811,-25],["AZ",2015,2,"eur",28,10,-31,14,40,124,306,557],["BD",1976,2,"asi",-41,57,27,null,null,null,264,-2],["BD",1987,1,"asi",42,38,24,null,99,74,18,25],["BY",1995,1,"eur",-117,-104,28,22210,7093,527,2164,148],["BY",1997,2,"eur",28,114,84,527,639,729,967,773],["BY",2009,2,"eur",102,2,78,148,129,77,307,66],["BY",2015,2,"eur",17,-38,-25,181,135,118,558,249],["BZ",2007,4,"lat",45,33,-16,-71,23,64,0,0],["BZ",2012,4,"lat",-1,39,41,16,13,5,0,0],["BZ",2017,4,"lat",0,-18,8,7,11,3,0,0],["BJ",1988,1,"afr",-15,34,-29,null,null,null,-9,71],["BO",1973,2,"lat",80,57,29,65,315,628,505,0],["BO",1980,4,"lat",1,-14,3,197,472,321,202,0],["BO",1981,2,"lat",-14,3,-39,472,321,1235,0,1613],["BO",1986,1,"lat",-17,-26,25,117496,2763,146,null,69],["BO",1994,1,"lat",43,47,47,85,79,102,83,39],["BA",1992,1,"eur",-93,-64,-22,null,null,null,null,null],["BW",1984,2,"afr",131,85,71,105,86,81,184,465],["BR",1976,2,"lat",52,103,49,null,null,null,313,325],["BR",1982,2,"lat",-42,8,-29,1017,1005,1350,928,2214],["BR",1983,4,"lat",8,-29,54,1005,1350,1921,2214,2203],["BR",1987,2,"lat",75,35,-1,1471,2283,6291,1873,null],["BR",1990,1,"lat",32,-44,10,14307,29477,4328,null,null],["BR",1992,2,"lat",10,-5,49,4328,9520,19274,null,null],["BR",1994,1,"lat",49,59,42,19274,20759,660,null,381],["BR",1999,2,"lat",3,5,44,32,49,70,563,9],["BR",2015,2,"lat",5,-35,-33,63,90,87,414,49],["BG",1990,4,"eur",-33,-91,-84,64,238,3384,null,null],["BG",1996,3,"eur",27,52,-141,621,1216,10584,1648,null],["BF",1990,1,"afr",22,-6,91,-5,-5,22,-147,36],["BI",1994,1,"afr",-62,-38,-79,97,149,193,41,-11],["KH",1992,2,"asi",76,70,41,null,null,null,763,1123],["CM",1987,1,"afr",68,-21,-78,78,131,17,-132,-9],["CM",1989,4,"afr",-78,-18,-61,17,-17,11,71,-147],["CM",1995,1,"afr",19,29,42,351,91,39,-101,25],["CV",1993,1,"afr",109,87,192,31,58,35,182,18],["CF",1976,1,"afr",4,54,38,null,null,null,115,28],["CF",1995,1,"afr",49,72,-40,246,192,37,-101,25],["TD",1983,1,"afr",53,157,20,null,null,203,160,147],["TD",1992,1,"afr",85,80,-157,32,-31,-84,-62,70],["CL",1972,2,"lat",96,-7,-50,201,778,3528,707,2438],["CL",1976,1,"lat",-123,36,111,3747,2119,920,1658,650],["CL",1981,1,"lat",82,67,-115,351,197,99,0,305],["CL",1982,2,"lat",67,-115,-49,197,99,273,305,548],["CL",1983,4,"lat",-115,-49,40,99,273,199,548,250],["CN",1998,1,"asi",93,79,77,28,-8,-14,-1,0],["CO",1982,1,"lat",23,9,16,275,247,196,176,230],["CO",1985,2,"lat",34,31,58,162,241,188,412,365],["CO",1998,1,"lat",34,6,-42,185,187,109,250,232],["KM",1994,2,"afr",25,-40,56,null,null,null,471,-101],["CD",1976,6,"afr",-50,-53,8,287,804,689,581,81],["CD",1983,3,"afr",-5,14,55,367,765,522,1242,1803],["CD",1989,2,"afr",5,-13,-66,711,1041,813,1039,884],["CD",1991,1,"afr",-66,-84,-105,813,21544,41292,null,null],["CD",1994,3,"afr",-135,-39,7,19869,237731,5419,null,null],["CD",1999,2,"afr",-16,-43,-69,291,2849,5139,1501,null],["CD",2009,2,"afr",74,5,86,173,28,71,448,119],["CD",2016,2,"afr",64,4,42,7,29,null,91,449],["CG",1986,4,"afr",-12,-69,2,null,42,4,-229,-132],["CG",1992,1,"afr",24,26,-10,-17,-39,49,-62,70],["CR",1981,6,"lat",8,-23,-73,181,371,901,1539,719],["CR",1987,1,"lat",55,48,34,118,168,208,121,208],["CR",1991,2,"lat",36,23,92,190,287,218,337,99],["CR",1994,1,"lat",71,45,42,98,135,232,105,144],["CI",1984,4,"afr",-39,-27,45,56,43,19,147,28],["CI",1988,1,"afr",-3,11,29,69,69,10,-9,71],["CI",2001,4,"afr",-3,-22,-27,25,44,31,31,-53],["CI",2010,4,"afr",36,68,-54,10,12,49,52,-48],["HR",1998,1,"eur",62,23,-8,42,64,40,33,118],["CZ",1996,1,"eur",62,42,-6,90,88,86,23,168],["CY",2011,1,"eur",23,4,-34,24,33,24,-48,83],["CY",2013,4,"eur",-34,-66,-18,24,-4,-14,-33,0],["DM",2002,4,"lat",-1,-31,58,13,2,15,0,0],["DO",1982,4,"lat",43,17,46,75,76,56,0,0],["DO",1985,2,"lat",13,-21,35,202,453,76,2113,-67],["DO",1990,2,"lat",44,-55,9,407,505,471,345,475],["DO",2003,7,"lat",45,-13,26,52,274,515,669,428],["EC",1982,7,"lat",56,6,-3,140,163,484,201,469],["EC",1998,1,"lat",43,33,-47,307,361,522,362,1164],["EC",1999,6,"lat",33,-47,11,361,522,961,1164,null],["EC",2008,4,"lat",19,66,11,23,84,52,0,0],["EG",1979,2,"mea",86,45,100,111,99,208,789,0],["EG",1980,1,"mea",45,100,73,99,208,103,0,0],["EG",1984,4,"mea",51,97,58,161,170,121,0,0],["EG",1990,2,"mea",49,57,11,213,168,197,788,1025],["EG",2016,2,"mea",44,43,42,104,138,295,303,774],["SV",1986,2,"lat",6,2,25,223,319,249,941,30],["SV",1989,1,"lat",19,10,48,198,176,240,0,370],["GQ",1980,2,"afr",null,null,58,null,null,null,-7,286],["GQ",1983,1,"afr",22,50,10,null,null,null,160,147],["ER",1993,1,"afr",null,135,212,null,null,null,784,93],["EE",1992,3,"eur",-80,-212,-57,null,null,898,null,null],["SZ",1985,2,"afr",62,38,123,129,205,137,511,25],["SZ",1995,1,"afr",24,48,38,138,123,64,21,185],["SZ",2015,2,"afr",21,17,29,57,50,78,176,153],["ET",1993,2,"afr",-87,131,32,105,35,76,784,93],["FJ",1998,2,"asi",-22,13,88,34,57,20,376,-9],["FI",1991,1,"eur",7,-59,-33,61,43,29,58,108],["FI",1993,2,"eur",-33,-8,40,29,22,11,275,-86],["GA",1986,4,"afr",-23,-8,-171,74,63,-9,-229,-132],["GA",2002,4,"afr",21,-2,22,21,0,22,-53,-164],["GM",1985,2,"afr",35,-8,41,221,183,566,86,778],["GM",1986,4,"afr",-8,41,25,183,566,235,778,22],["GM",2003,2,"afr",-33,69,71,86,170,142,432,53],["GE",1991,1,"eur",-148,-211,-449,null,null,null,null,null],["GE",1992,2,"eur",-211,-449,-293,null,null,null,null,null],["GE",1999,2,"eur",31,29,18,36,192,41,457,-24],["GH",1978,2,"afr",23,85,-25,1165,731,544,534,559],["GH",1982,1,"afr",-35,-69,-46,1165,223,1229,0,2211],["GH",1983,2,"afr",-69,-46,86,223,1229,397,2211,null],["GH",1993,2,"afr",39,49,33,101,250,249,485,473],["GH",2000,2,"afr",44,37,40,49,402,415,1044,315],["GH",2009,2,"afr",91,48,79,165,192,107,335,18],["GH",2014,2,"afr",73,29,21,117,155,171,462,282],["GR",1983,2,"eur",-11,-11,20,210,202,185,318,280],["GR",2012,4,"eur",-99,-83,-23,33,15,-9,83,-33],["GD",2004,4,"lat",95,-6,133,22,23,35,0,0],["GT",1986,2,"lat",-6,1,35,187,369,123,875,333],["GN",1982,2,"afr",6,18,13,null,null,null,68,33],["GN",1985,5,"afr",14,50,31,null,null,null,10,null],["GN",1993,1,"afr",33,50,40,null,null,null,59,22],["GN",2005,2,"afr",23,30,26,null,314,347,624,413],["GW",1980,2,"afr",20,-160,182,null,null,null,-7,286],["GW",1994,2,"afr",21,32,44,481,152,454,961,-101],["GW",1995,1,"afr",32,44,116,152,454,507,-101,25],["GW",2014,1,"afr",33,10,61,12,-15,15,0,197],["GY",1982,4,"lat",15,-132,-68,null,null,null,67,0],["GY",1987,2,"lat",-9,9,-37,null,null,null,1283,25],["GY",1993,1,"lat",78,82,85,null,null,null,14,91],["HT",1992,2,"lat",19,-53,-54,154,194,297,624,308],["HT",1994,1,"lat",-54,-120,99,297,393,276,173,5],["HT",2003,2,"lat",11,35,-13,70,287,210,448,-95],["HN",1981,4,"lat",130,73,44,181,94,90,0,0],["HN",1990,2,"lat",71,212,260,99,233,340,null,null],["HU",1991,1,"eur",-35,-119,-31,284,348,237,182,57],["IS",1975,2,"eur",57,6,60,425,494,319,538,185],["IS",1981,2,"eur",57,43,22,585,518,502,506,710],["IS",1989,2,"eur",-1,3,12,257,208,155,326,22],["IN",1993,1,"asi",55,48,67,118,63,102,177,29],["ID",1979,2,"asi",68,73,99,81,162,180,409,6],["ID",1999,4,"asi",-131,8,49,585,205,37,-216,72],["IR",1985,2,"mea",-71,19,-98,125,44,184,11,-135],["IR",1992,4,"mea",127,33,-15,171,258,212,-29,null],["IR",1993,2,"mea",33,-15,-17,258,212,314,null,379],["IR",2000,2,"mea",32,41,20,201,145,113,7,-6],["IR",2013,2,"mea",-37,-15,50,273,366,166,512,409],["IL",1975,2,"mea",65,32,3,397,393,313,423,251],["IL",1980,2,"mea",62,17,53,783,1310,1168,1017,1231],["IL",1983,1,"mea",21,34,9,1204,1460,3732,1316,null],["IL",1985,2,"mea",9,40,42,3732,3072,476,null,262],["IT",1981,2,"eur",34,8,4,211,180,165,327,190],["JM",1978,6,"lat",-26,-1,-11,112,349,291,555,249],["JM",1983,2,"lat",21,19,-15,65,116,278,85,1041],["JM",1991,2,"lat",42,48,20,220,511,773,687,895],["JM",1996,1,"lat",23,-1,-11,199,264,97,56,-46],["JM",2010,4,"lat",-43,-15,17,96,126,76,-8,-15],["JP",1997,1,"asi",31,14,-18,1,17,7,112,82],["JO",1989,7,"mea",15,-107,-3,66,257,162,535,155],["KZ",1999,2,"eur",-19,27,98,71,83,132,526,189],["KZ",2008,1,"eur",89,33,12,108,171,73,-18,226],["KZ",2015,2,"eur",42,12,11,68,67,144,237,543],["KE",1985,1,"afr",18,43,72,103,130,25,140,-13],["KE",1992,1,"afr",14,-8,4,201,273,460,171,800],["KE",1993,2,"afr",-8,4,26,273,460,288,800,-34],["KW",1982,1,"mea",-189,-117,79,74,78,47,33,12],["KG",1995,1,"eur",-201,-54,71,null,null,319,-2,184],["KG",1997,2,"eur",71,99,21,319,234,105,355,200],["LA",1986,2,"asi",51,49,-14,null,null,null,727,974],["LA",1997,2,"asi",69,69,40,130,275,910,368,1618],["LV",1992,2,"eur",-126,-321,-50,null,9517,1090,null,-83],["LV",1995,1,"eur",22,-9,23,359,250,176,-57,44],["LB",1990,3,"mea",-425,265,494,null,null,null,399,335],["LS",1985,2,"afr",55,26,47,110,133,180,511,25],["LS",2015,2,"afr",17,31,36,54,32,66,176,153],["LR",1980,4,"afr",33,-41,-21,null,null,null,0,0],["LR",1991,1,"afr",-510,-142,-351,null,null,null,0,0],["LY",2002,2,"mea",-18,-10,130,-88,-98,-22,1100,18],["LT",1992,2,"eur",-57,-213,-162,null,10206,4105,null,1450],["LT",1995,1,"eur",-98,33,50,723,396,246,6,0],["MG",1981,4,"afr",10,-98,-19,182,305,318,286,287],["MG",1984,2,"afr",9,18,12,193,99,106,340,149],["MG",1988,1,"afr",12,34,41,150,269,90,316,140],["MG",1994,2,"afr",21,0,17,100,389,491,603,391],["MG",2004,2,"afr",98,53,48,-17,140,184,509,72],["MW",1982,4,"afr",-53,25,37,118,98,135,179,113],["MW",1994,2,"afr",97,-102,167,228,346,833,984,749],["MW",2012,2,"afr",49,19,54,76,213,273,592,463],["MV",1975,2,"asi",57,-80,6,null,null,null,467,451],["ML",1987,1,"afr",-8,-8,108,null,null,null,-132,-9],["MR",1984,1,"afr",37,-32,30,null,null,null,164,208],["MR",1993,2,"afr",19,59,-31,101,94,41,388,23],["MX",1977,2,"lat",44,34,90,158,291,175,463,9],["MX",1981,1,"lat",88,96,0,264,279,589,68,1301],["MX",1994,1,"lat",29,44,-59,98,70,350,83,902],["MX",1995,2,"lat",44,-59,62,70,350,344,902,184],["MD",1999,2,"eur",-65,-34,21,77,393,313,958,182],["MD",2002,4,"eur",61,78,66,98,53,117,55,28],["MD",2014,1,"eur",90,50,-3,46,51,97,115,341],["MN",1990,2,"asi",42,-32,-87,null,null,null,null,null],["MN",1997,2,"asi",22,39,33,469,366,94,441,64],["MN",2008,1,"asi",102,89,-13,96,280,76,-4,233],["MA",1980,1,"mea",48,36,-17,83,94,125,10,314],["MA",1981,2,"mea",36,-17,90,94,125,105,314,164],["MA",1983,4,"mea",90,14,64,105,62,124,181,239],["MZ",1984,4,"afr",-157,-65,10,null,null,null,56,17],["MZ",1987,3,"afr",-23,147,82,null,null,null,null,805],["MZ",2015,2,"afr",77,74,47,26,36,174,275,577],["MM",1975,2,"asi",53,42,61,252,317,224,312,51],["MM",1990,2,"asi",37,28,-7,272,176,323,-55,-9],["MM",1996,2,"asi",69,64,57,252,163,297,44,55],["MM",2001,2,"asi",137,113,120,-1,211,571,36,-16],["MM",2007,2,"asi",131,120,103,200,350,268,-39,-31],["MM",2012,2,"asi",56,73,84,50,15,56,null,457],["NA",1984,2,"afr",-18,-2,5,null,null,null,324,511],["NA",2015,2,"afr",61,43,0,54,34,67,188,142],["NP",1984,2,"asi",-30,97,61,124,28,81,132,109],["NP",1988,1,"asi",17,77,43,108,90,88,67,167],["NP",1992,2,"asi",64,41,38,156,171,75,147,138],["NC",1981,2,"asi",-4,-70,24,null,null,null,286,209],["NZ",1984,2,"asi",35,48,16,73,62,154,179,147],["NI",1979,2,"lat",-78,-265,46,null,null,null,353,57],["NI",1980,4,"lat",-265,46,54,null,null,null,57,0],["NI",1985,2,"lat",-16,-41,-10,null,null,null,1637,1509],["NI",1990,3,"lat",-17,-1,-2,null,null,null,null,null],["NI",2000,1,"lat",70,41,30,null,71,60,74,54],["NE",1983,5,"afr",22,-39,-168,116,-25,84,160,147],["NG",1983,6,"afr",-68,-109,-11,77,232,178,76,58],["NG",1989,2,"afr",73,19,118,545,505,74,623,91],["NG",1991,1,"afr",118,4,46,74,130,446,233,746],["NG",1997,2,"afr",42,29,26,293,85,100,0,0],["NG",2009,1,"afr",68,80,80,116,125,137,256,10],["NG",2016,2,"afr",27,-16,8,90,157,165,317,206],["MK",1993,1,"eur",-66,-75,-18,null,null,1266,null,null],["NO",1991,1,"eur",20,29,36,41,34,23,36,-41],["PK",1972,2,"mea",5,8,71,47,52,231,823,151],["PA",1983,4,"lat",53,-45,27,43,21,16,0,0],["PA",1988,1,"lat",-18,-134,16,10,4,2,0,0],["PG",1995,2,"asi",59,-33,77,29,173,116,265,31],["PY",1982,4,"lat",92,-14,-30,130,51,134,0,0],["PY",1984,2,"lat",-30,28,45,134,203,252,595,526],["PY",1989,2,"lat",59,69,41,226,264,373,920,164],["PY",1995,1,"lat",53,68,16,206,134,98,31,48],["PY",2002,2,"lat",-8,0,43,73,105,142,392,124],["PE",1976,2,"lat",43,14,3,236,335,381,381,511],["PE",1978,4,"lat",3,-26,41,381,578,667,856,437],["PE",1981,2,"lat",59,56,-2,591,754,644,462,652],["PE",1983,1,"lat",-2,-104,36,644,1112,1102,1335,1129],["PE",1988,2,"lat",97,-94,-123,858,6670,33987,null,null],["PH",1983,7,"asi",37,19,-70,102,100,503,301,503],["PL",1981,4,"eur",null,null,null,97,191,1036,157,658],["PL",1992,1,"eur",-70,25,37,768,461,370,288,329],["PT",1983,2,"eur",21,-2,-19,217,240,284,394,321],["RO",1996,2,"eur",62,39,-48,322,388,1548,517,1324],["RO",1998,1,"eur",-48,-20,-4,1548,591,458,238,728],["RU",2008,1,"eur",85,52,-78,90,141,116,-28,277],["RU",2014,2,"eur",18,7,-20,68,78,155,205,588],["RW",1991,2,"afr",-24,-25,59,42,196,96,495,70],["ST",1987,2,"afr",-58,-29,20,null,null,null,405,593],["ST",1992,3,"afr",12,7,11,null,null,null,null,338],["ST",1997,2,"afr",15,10,25,null,358,505,1066,512],["SN",1981,4,"afr",40,52,80,87,59,174,286,209],["SN",1988,1,"afr",63,-8,40,-41,-18,4,-9,71],["RS",2000,2,"eur",-103,61,68,425,711,950,null,59],["SC",2008,6,"afr",89,-27,-25,53,370,318,411,439],["SL",1977,4,"afr",-4,0,24,null,null,null,30,-87],["SL",1983,2,"afr",48,-21,41,null,null,null,522,331],["SL",1989,2,"afr",-71,7,33,null,null,null,840,1532],["SL",1990,1,"afr",7,33,24,null,null,null,1532,950],["SL",1998,2,"afr",-59,18,-20,null,null,null,593,154],["SK",1998,1,"eur",55,38,-5,61,67,106,48,174],["SI",1992,1,"eur",-89,-55,28,1148,2099,318,1948,393],["ZA",1984,2,"afr",-18,51,-12,123,115,163,324,511],["ZA",1985,4,"afr",51,-12,0,115,163,187,511,25],["ZA",2015,2,"afr",14,13,7,61,45,66,176,153],["SS",2015,2,"afr",34,-108,null,17,528,3800,222,null],["ES",1977,1,"eur",33,28,15,176,245,198,135,9],["ES",1983,2,"eur",12,18,18,144,122,113,306,121],["LK",1978,2,"asi",51,57,64,12,121,107,759,-2],["LK",1989,1,"asi",25,23,64,140,116,215,133,111],["SD",1979,4,"afr",-59,-50,15,192,311,254,137,165],["SD",1981,2,"afr",15,74,60,254,246,257,118,704],["SD",1988,2,"afr",142,-3,89,206,647,667,500,0],["SD",1993,2,"afr",66,46,10,1176,1014,1154,635,818],["SD",2012,2,"afr",-32,-170,20,181,356,365,340,331],["SR",1990,2,"lat",42,-45,27,8,217,260,0,0],["SR",1995,2,"lat",34,0,10,3685,2356,-7,990,-94],["SR",2001,2,"lat",21,42,28,594,386,155,647,77],["SR",2016,2,"lat",-34,-49,16,69,554,220,823,202],["SE",1991,1,"eur",8,-11,-12,104,94,24,22,-37],["SE",1993,2,"eur",-12,-21,40,24,47,22,336,-9],["SY",1988,2,"mea",17,180,-136,595,346,114,1860,0],["TJ",1999,2,"eur",53,37,83,null,null,null,594,677],["TJ",2015,2,"eur",67,60,69,61,57,60,248,271],["TZ",1984,4,"afr",-4,47,12,271,361,333,372,143],["TZ",1985,2,"afr",47,12,55,361,333,324,143,871],["TZ",1987,1,"afr",55,48,73,324,299,312,965,545],["TZ",1990,2,"afr",38,70,57,258,358,287,360,124],["TH",1983,1,"asi",54,56,58,53,37,9,0,28],["TG",1979,4,"afr",110,-52,146,4,75,123,-57,-7],["TG",1993,1,"afr",-40,-151,150,14,-10,392,70,961],["TT",1986,2,"lat",-41,-33,-46,76,77,108,469,0],["TT",1989,4,"lat",-39,-8,15,78,114,111,106,0],["TN",1991,1,"mea",79,39,78,65,82,58,53,-43],["TR",1978,6,"eur",34,15,-6,260,619,635,349,280],["TR",1982,1,"eur",49,36,50,376,291,314,462,387],["TR",1984,2,"eur",50,67,42,314,484,450,626,424],["TR",1991,2,"eur",93,7,50,603,660,701,599,647],["TR",1996,2,"eur",79,72,74,891,804,857,776,866],["TR",2000,1,"eur",-31,70,-55,649,549,544,493,960],["TR",2001,2,"eur",70,-55,64,549,544,450,960,230],["TM",2008,2,"eur",111,147,61,null,null,null,null,null],["UG",1988,2,"afr",40,83,64,null,null,null,1477,1102],["UG",1994,1,"afr",83,64,115,null,100,66,-180,-11],["UA",1998,7,"eur",-30,-19,-2,159,106,227,316,686],["UA",2008,1,"eur",82,22,-151,128,252,159,43,479],["UA",2009,2,"eur",22,-151,41,252,159,94,479,19],["UA",2014,3,"eur",0,-101,-98,-2,121,487,487,838],["UA",2015,4,"eur",-101,-98,24,121,487,139,838,170],["US",1988,1,"nam",35,42,37,37,41,48,0,0],["UY",1972,2,"lat",-3,-13,3,240,765,970,1140,615],["UY",1981,1,"lat",58,16,-98,635,340,190,190,284],["UY",1983,6,"lat",-98,-103,-11,190,492,553,1481,626],["UY",1990,2,"lat",11,3,35,804,1125,1020,883,725],["UY",2002,7,"lat",-38,-77,8,44,140,194,596,327],["UZ",2000,2,"eur",43,38,42,null,null,null,899,null],["VE",1982,4,"lat",-13,26,-97,null,null,null,0,0],["VE",1984,2,"lat",-97,52,7,null,null,null,632,69],["VE",1989,2,"lat",64,-140,67,null,null,null,1393,352],["VE",1994,3,"lat",3,-23,39,null,null,null,617,204],["VE",2002,2,"lat",34,-87,-78,null,null,null,604,384],["VE",2010,2,"lat",-31,-16,41,271,282,261,203,661],["VE",2017,4,"lat",-171,-157,-196,2549,4381,653741,78,null],["VN",1987,2,"asi",28,36,51,null,null,null,2442,null],["VN",1997,1,"asi",93,82,58,57,32,73,59,136],["YE",1995,2,"mea",67,57,46,494,551,307,2400,1306],["YE",1996,1,"mea",57,46,52,551,307,22,1306,373],["ZM",1983,6,"afr",-28,-20,-3,null,null,null,356,440],["ZM",1989,2,"afr",63,-10,-5,510,1234,1070,671,1193],["ZM",1995,1,"afr",-86,29,62,546,349,431,291,398],["ZM",1996,2,"afr",29,62,38,349,431,244,398,88],["ZM",2009,2,"afr",78,92,103,124,134,85,347,-49],["ZM",2015,2,"afr",47,29,38,78,101,179,403,194],["ZW",1983,2,"afr",26,16,-19,null,null,null,335,241],["ZW",1991,2,"afr",70,55,-90,null,null,null,477,408],["ZW",1995,1,"afr",92,2,104,null,null,null,63,154],["ZW",1998,2,"afr",27,29,-8,null,null,null,955,618],["ZW",2003,2,"afr",-89,-170,-58,null,null,null,null,null]], NAM={"AL":"アルバニア","DZ":"アルジェリア","AO":"アンゴラ","AR":"アルゼンチン","AM":"アルメニア","AZ":"アゼルバイジャン","BD":"バングラデシュ","BY":"ベラルーシ","BZ":"ベリーズ","BJ":"ベナン","BO":"ボリビア","BA":"ボスニア・ヘルツェゴビナ","BW":"ボツワナ","BR":"ブラジル","BG":"ブルガリア","BF":"ブルキナファソ","BI":"ブルンジ","KH":"カンボジア","CM":"カメルーン","CV":"カーボベルデ","CF":"中央アフリカ共和国","TD":"チャド","CL":"チリ","CN":"中国","CO":"コロンビア","KM":"コモロ","CD":"コンゴ民主共和国(キンシャサ)","CG":"コンゴ共和国(ブラザビル)","CR":"コスタリカ","CI":"コートジボワール","HR":"クロアチア","CZ":"チェコ","CY":"キプロス","DM":"ドミニカ国","DO":"ドミニカ共和国","EC":"エクアドル","EG":"エジプト","SV":"エルサルバドル","GQ":"赤道ギニア","ER":"エリトリア","EE":"エストニア","SZ":"エスワティニ","ET":"エチオピア","FJ":"フィジー","FI":"フィンランド","GA":"ガボン","GM":"ガンビア","GE":"ジョージア","GH":"ガーナ","GR":"ギリシャ","GD":"グレナダ","GT":"グアテマラ","GN":"ギニア","GW":"ギニアビサウ","GY":"ガイアナ","HT":"ハイチ","HN":"ホンジュラス","HU":"ハンガリー","IS":"アイスランド","IN":"インド","ID":"インドネシア","IR":"イラン","IL":"イスラエル","IT":"イタリア","JM":"ジャマイカ","JP":"日本","JO":"ヨルダン","KZ":"カザフスタン","KE":"ケニア","KW":"クウェート","KG":"キルギス","LA":"ラオス","LV":"ラトビア","LB":"レバノン","LS":"レソト","LR":"リベリア","LY":"リビア","LT":"リトアニア","MG":"マダガスカル","MW":"マラウイ","MV":"モルディブ","ML":"マリ","MR":"モーリタニア","MX":"メキシコ","MD":"モルドバ","MN":"モンゴル","MA":"モロッコ","MZ":"モザンビーク","MM":"ミャンマー (ビルマ)","NA":"ナミビア","NP":"ネパール","NC":"ニューカレドニア","NZ":"ニュージーランド","NI":"ニカラグア","NE":"ニジェール","NG":"ナイジェリア","MK":"北マケドニア","NO":"ノルウェー","PK":"パキスタン","PA":"パナマ","PG":"パプアニューギニア","PY":"パラグアイ","PE":"ペルー","PH":"フィリピン","PL":"ポーランド","PT":"ポルトガル","RO":"ルーマニア","RU":"ロシア","RW":"ルワンダ","ST":"サントメ・プリンシペ","SN":"セネガル","RS":"セルビア","SC":"セーシェル","SL":"シエラレオネ","SK":"スロバキア","SI":"スロベニア","ZA":"南アフリカ","SS":"南スーダン","ES":"スペイン","LK":"スリランカ","SD":"スーダン","SR":"スリナム","SE":"スウェーデン","SY":"シリア","TJ":"タジキスタン","TZ":"タンザニア","TH":"タイ","TG":"トーゴ","TT":"トリニダード・トバゴ","TN":"チュニジア","TR":"トルコ","TM":"トルクメニスタン","UG":"ウガンダ","UA":"ウクライナ","US":"アメリカ合衆国","UY":"ウルグアイ","UZ":"ウズベキスタン","VE":"ベネズエラ","VN":"ベトナム","YE":"イエメン","ZM":"ザンビア","ZW":"ジンバブエ"}, SP=[["snb15",2015,"スイスフラン・ショック","スイス中銀、対ユーロの下限を撤廃","フランの気配値が飛び、提示価格の差が広がる","価格提示が戻り始める。新しい水準で取引が続く","https://www.snb.ch/en/publications/communication/press-releases/2015/pre_20150115","gap","CHF:1350 EUR:-36 USD:12",[-95,-72,45,-6,10,208],218,"SNB、金利も引き下げ。為替下限のない市場で流動性を見極め",88,-19],["erm92",1992,"ポンド危機","ポンドが欧州の為替変動幅の下限に接近","英国がERM参加を停止、ポンドの気配値が下へ飛ぶ","予定されていた追加利上げを取り消し、再評価が続く","https://www.bankofengland.co.uk/about/history","break","GBP:-610 CHF:49 USD:38",[-95,-35,105,0,-105,120],105,"参加停止に伴い追加利上げの方針を取り消す。変動相場へ",95,-12],["brexit16",2016,"英国EU離脱国民投票","英国の開票結果を受け、ポンドの板が薄くなる","離脱票の優勢が明らかになり、英通貨・国内株に売り","取引が戻る一方、国内需要の見方は割れる","https://www.bankofengland.co.uk/financial-stability-report/2016/july-2016","step","GBP:-820 EUR:-145 CHF:120 JPY:95",[-280,-220,190,-45,-120,175],95,"英中銀、流動性供給の準備を表明。金融機関を通じ安定を図る",225,-23],["ldi22",2022,"英国債・LDIショック","英国の超長期債が下落、長期金利が急上昇","年金運用に担保の差し入れ要求、国債売りが連鎖","英中銀が長期債買い入れを発表、売り圧力が和らぐ","https://www.bankofengland.co.uk/financial-stability-report/2022/december-2022","relief","GBP:-325 USD:26 CHF:41",[-130,-56,230,-19,-52,180],65,"英中銀が長期国債の一時買入れで市場の機能維持を図る",105,4],["wall29",1929,"ウォール街大暴落","ニューヨーク株の下げが広がる","株式市場で追加売りが膨らみ、値付けが不安定に","金融当局の流動性供給を受けても株価に振れが残る","https://www.federalreservehistory.org/essays/stock-market-crash-of-1929","double","USD:43 CHF:60 JPY:42 AUD:-110 NZD:-70",[-1250,-682,365,-100,-125,390],160,"NY連銀が市場機能の維持に動く。短期的な資金需要を点検",380,-38],["black87",1987,"ブラックマンデー","主要市場の株価下落が国境を越える","先物と現物で売りが重なり、板の厚みが失われる","米連邦準備制度が流動性支援の姿勢を示す","https://www.federalreservehistory.org/essays/stock-market-crash-of-1987","relief","USD:-52 CHF:62 JPY:73 AUD:-95",[-1780,-930,220,-55,-80,455],112,"FRBが資金供給に応じる姿勢を示す。市場の落ち着きを見極め",255,-26],["gold71",1971,"ドルと金の交換停止","米政府、外国当局向けドルの金交換停止を発表","固定相場の見直しを意識し、主要通貨の値付けが変化","国際通貨体制の再編が焦点に移る","https://www.federalreservehistory.org/essays/gold-convertibility-ends","step","USD:-420 CHF:106 JPY:82",[-105,-160,62,25,-40,170],76,"各国の通貨当局が新しい国際通貨体制を模索する",530,12],["oil73",1973,"第一次石油危機","石油の輸出制限で供給見通しが悪化","輸入負担と物価上昇を織り込む動きが広がる","原油確保と省エネルギーへの切り替えが課題に","https://www.federalreservehistory.org/essays/oil-shock-of-1973-74","grind","CAD:155 JPY:-215 EUR:-114 CHF:76",[-720,-850,145,1850,-145,185],51,"エネルギー政策と輸入・物価対策をめぐる各国の対応に注目",440,42],["oil79",1979,"イラン革命と第二次石油危機","イランの原油供給が縮小","供給不安に在庫確保が重なり、原油買いが続く","他産油国の増産を見ながら業種間の差が広がる","https://www.eia.gov/TODAYinENERGY/detail.php?id=730","double","CAD:176 JPY:-160 EUR:-85 USD:52",[-440,-610,90,1500,-128,230],59,"輸入国の物価対応と他産油国の供給確保が焦点",325,34],["gulf90",1990,"湾岸危機による供給ショック","湾岸地域で原油出荷の先行きが不透明に","供給途絶への警戒で原油の上げが広がる","代替調達の見通しによって原油の上げ幅が変わる","https://www.eia.gov/TODAYinENERGY/detail.php?id=730","relief","CAD:144 JPY:-78 EUR:-65 CHF:63",[-440,-550,127,1300,-100,215],72,"原油供給の穴を埋める代替調達と産油国の対応に注目",205,11],["iraniraq80",1980,"イラン・イラク戦争と原油需給","産油地域の情勢悪化で供給見通しを見直す","原油輸入国でコスト負担を織り込む動き","供給の穴をどこまで埋められるかが焦点に","https://www.eia.gov/finance/markets/crudeoil/spot_prices.php","step","CAD:121 EUR:-61 JPY:-113 CHF:52",[-370,-440,120,1010,-68,140],55,"供給見通しを受け各国は石油調達と省エネルギーを点検",180,24],["saudi19",2019,"サウジ原油供給の急減","原油供給が縮小、再開時期を巡って相場が動く","業者が短期の調達量を確保、近い限月に買い","新たな供給見通しに反応し、原油の上げ幅が縮小","https://www.eia.gov/TodayinEnergy/detail.php?id=42675","relief","CAD:98 JPY:-52 EUR:-32",[-80,-125,40,1200,-48,115],40,"産油国の供給回復の説明と買付需要を見極める",125,5],["wti20",2020,"WTI期近限月ショック","原油需要が落ち、貯蔵余地の少なさに注目が集まる","限月交代を前に期近先物で手じまい。現物供給の途絶ではない","期先・他の油種と期近限月の価格差が焦点に","https://www.eia.gov/TodayinEnergy/detail.php?id=43495","whip","CAD:-208 USD:30 JPY:32 AUD:-56",[-165,-91,105,-2100,-85,244],69,"在庫・受渡条件の評価を更新。現物への波及は別のリスク",120,-14],["ukr22",2022,"ウクライナ侵攻・欧州エネルギーショック","欧州のエネルギー調達に強い警戒が広がる","輸送と保険の条件が変わり、ガス・原油の価格が振れる","調達先の組み替えが進み、エネルギー集約産業に負担","https://www.ecb.europa.eu/press/economic-bulletin/focus/2022/html/ecb.ebbox202204_01~68ef3c3dc6.en.html","double","EUR:-274 CHF:132 USD:98 CAD:110",[-432,-263,188,1450,-240,230],85,"国際エネルギー機関の備蓄放出や欧州の代替供給を注視",260,18],["jfk63",1963,"米大統領暗殺による市場中断","米大統領の暗殺が伝えられ、株式市場の取引を中断","株式の売買が止まる一方、為替市場の取引は続く","NY連銀が為替の安定を支え、取引再開後の値付けに注目","https://www.newyorkfed.org/medialibrary/media/research/monthly_review/1963_pdf/12_1_63.pdf#page=1","whip","USD:-58 CHF:45 JPY:25",[-230,-115,40,4,-26,150],100,"NY連銀が為替市場の安定維持に動く",85,-7],["asia97",1997,"アジア通貨危機","タイの通貨制度変更を受け、域内通貨に売り","外貨建て短期債務への懸念で資金調達が難しくなる","資金支援や返済条件の調整が進む一方、国ごとに回復差","https://www.federalreservehistory.org/essays/asian-financial-crisis","double","SGD:-320 AUD:-145 NZD:-98 USD:67 JPY:-66",[-350,-436,415,-82,-1700,260],134,"IMFを中心とした資金支援・制度対応が焦点になる",135,-19],["mex82",1982,"メキシコ債務危機","メキシコの対外債務の支払いが難しいことが判明","債権銀行への波及が懸念され、中南米の調達条件が悪化","銀行・当局との返済計画調整が焦点に移る","https://www.federalreservehistory.org/essays/latin-american-debt-crisis","grind","USD:35 CAD:-62 CHF:39 AUD:-27",[-220,-83,390,-84,-890,140],47,"国際的な支援・債務再編による資金繰り改善を点検",180,12],["ltcm98",1998,"ロシア危機とLTCMの資金繰り","ロシア発の信用不安で、相対価値取引が逆回転","借入を使った運用の手じまいで流動性が細る","民間金融機関がLTCMへの資本注入で合意","https://www.federalreservehistory.org/essays/ltcm-near-failure","relief","JPY:186 CHF:91 AUD:-117 NZD:-85",[-448,-281,465,-51,-621,312],110,"民間金融機関の資本支援の枠組みが示される",115,-25],["gfc07",2007,"世界金融危機","住宅ローンを裏付けにした資産の価格が揺らぐ","金融機関の経営不安から短期ドル資金への需要が膨らむ","資金供給策の拡充後も信用スプレッドは尾を引く","https://www.federalreservehistory.org/essays/great-recession-and-its-aftermath","double","USD:285 JPY:275 EUR:-170 AUD:-483 NZD:-455 CAD:-145 SGD:-95",[-1500,-1250,500,-620,-730,460],142,"金融機関・当局の資金支援、金融緩和で連鎖防止を図る",315,-65],["cfa94",1994,"CFAフランの切り下げ","CFAフラン圏が対フランス・フランの平価を変更","輸入コストと現地通貨建て価格の見直しが進む","新平価のもとで産品輸出・輸入の条件を再評価","https://www.imf.org/external/pubs/ft/ar/archive/pdf/ar1994.pdf#page=24","step","EUR:-18 USD:9 CHF:8",[-22,-9,25,-2,-1900,41],18,"新平価の下で財政・通貨の政策計画を調整",95,5],["repo19",2019,"米短期資金のレポ金利急騰","法人税納付と米国債決済が重なり、短期資金が細る","担保付き資金の金利が跳ね、ドル調達の提示条件に差","ニューヨーク連銀の資金供給後、取引金利が落ち着く","https://www.federalreserve.gov/econres/notes/feds-notes/what-happened-in-money-markets-in-september-2019-20200227.html","relief","USD:58 GBP:-10 EUR:-9",[-52,-32,94,-5,-18,90],39,"NY連銀がレポオペで短期資金供給を行う",-47,-12],["pepp20",2020,"欧州のパンデミック緊急購入","景気悪化懸念で、域内国債の条件に開き","欧州中銀が緊急購入策を発表、資金調達条件を下支え","国債市場の分断懸念が後退し、信用市場の需給を再評価","https://www.ecb.europa.eu/press/economic-bulletin/focus/2020/html/ecb.ebbox202005_03~12b5ff68bf.en.html","reverse","EUR:115 CHF:-43 JPY:-24",[266,113,-190,23,64,-90],40,"ECB、資産購入によって域内価格伝達の機能を支える",175,-24],["svb23",2023,"米地銀の預金流出","米地銀の有価証券売却損と資本調達計画に注目","預金流出が続き、銀行が閉鎖される","預金保護策が示され、他行への波及を市場が点検","https://www.federalreserve.gov/publications/2023-April-SVB-Key-Takeaways.htm","relief","USD:-124 CHF:78 JPY:80 AUD:-69",[-350,-186,218,-36,-91,210],73,"当局が預金保護策を示す。他行の流動性への懸念を点検",255,-29],["qqe13",2013,"日銀量的・質的緩和","日銀、金融調節の操作目標をマネタリーベースへ変更","国債などの買い入れ拡大を受けて、円と国内株が反応","新しい金融政策の規模を市場参加者が織り込む","https://www.boj.or.jp/en/mopo/outline/ref_qqe.htm","step","JPY:-287 USD:5 AUD:25",[80,500,-55,32,46,-38],43,"日銀がマネタリーベース・資産買入れを拡大する方針",65,4],["ycc16",2016,"長短金利操作の導入","日銀が長短金利操作を導入","長期金利の経路に注目が集まり、国債と円が変動","金利の動きと金融株の反応を市場が見比べる","https://www.boj.or.jp/en/about/press/koen_2016/ko160926a.htm","whip","JPY:-70 USD:2",[31,153,-27,2,15,28],31,"日銀、長短金利操作で政策を新たな枠組みに移す",-65,9],["boj24",2024,"日銀のマイナス金利解除","日銀、短期金利を中心に据える政策へ移行","金利正常化の先行きと緩和的な金融環境を同時に評価","債券の金利差を見ながら円の注文が交錯する","https://www.boj.or.jp/en/mopo/mpmdeci/state_2024/k240319a.htm","whip","JPY:82 AUD:-12",[-22,-68,25,-3,-12,55],37,"日銀が新しい短期金利の誘導目標を公表する",20,6],["carry24",2024,"円キャリー巻き戻し","米景気指標への懸念からリスク資産を減らす動き","円を借りた取引の手じまいが重なり、日本株・通貨が大きく振れる","借入を使った持ち高の整理が一巡し、値動きが落ち着く","https://www.bis.org/publ/bisbull90.htm","relief","JPY:485 CHF:132 AUD:-275 NZD:-290 USD:18",[-605,-1080,144,-110,-228,390],103,"市場が金利見通しとレバレッジ解消の余波を点検",105,-18]], N=REG.length+SP.length;
const span=208, maxTick=10_000_000;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), ri=Math.round;
const bits=v=>+(!!(v&1))+(!!(v&2))+(!!(v&4));
const zero=()=>Array(17).fill(0);
const shape={gap:[1,.94,.84,.82],break:[.08,.88,1,.67],step:[.64,.87,1,.72],grind:[.17,.52,1,.7],double:[.58,.38,1,.59],relief:[.74,1,.32,.18],whip:[.65,-.23,.41,.13],reverse:[-.21,.44,1,.48]};
const types=['','銀行危機','通貨危機','銀行・通貨の複合危機','政府債務危機','銀行・政府債務の複合危機','通貨・政府債務の複合危機','銀行・通貨・政府債務の複合危機'];
const regionChannel={eur:['EUR','欧州の借入条件'],asi:['SGD','アジアの決済需要'],lat:['CAD','米州の信用と商品需要'],afr:['EUR','欧州との貿易金融'],mea:['EUR','地中海・中東の交易条件'],nam:['USD','北米の資金調達']};
const dualCC={GB:'GBP',US:'USD',JP:'JPY',NZ:'NZD',CA:'CAD',AU:'AUD',CH:'CHF',SG:'SGD'};
const noData=v=>v==null?null:v/10;
const observed=(a,b)=>a===null||b===null?0:a-b;
function hash(seed,n,s){let z=(seed^Math.imul(n+1,0x9e3779b1)^Math.imul(s+1,0x85ebca77))>>>0;z^=z>>>16;z=Math.imul(z,0x7feb352d);z^=z>>>15;z=Math.imul(z,0x846ca68b);return (z^z>>>16)>>>0}
function vector(text){const v=zero();for(const e of text.split(' ')){const [cc,q]=e.split(':'),k=C.indexOf(cc);if(k<0||!Number.isFinite(+q))throw Error('bad currency');v[k]=+q}return v}
const WB='https://doi.org/10.1596/978-1-4648-1544-7';
function regional(row){
 const [cc,year,mask,region,...obs]=row,[g0,g1,g2,i0,i1,i2,d1,d2]=obs.map(noData),[proxy,channel]=regionChannel[region],curr=dualCC[cc]||proxy,
     direct=!!dualCC[cc],name=NAM[cc],slow=clamp(observed(g0,g1),-12,28), bounce=clamp(observed(g2,g1),-20,28),
     price=clamp(i1??0,-4,80),accel=clamp(observed(i1,i0),-20,65),disinfl=clamp(observed(i1,i2),-35,55),
     dep=clamp(d1??0,-18,80),nextDep=clamp(d2??0,-18,80),sum=bits(mask);
 const economic=clamp((mask&1?30:0)+(mask&2?35:0)+(mask&4?30:0)+slow*1.7+price*.23+dep*.47,16,208);
 // A non-tradable local currency never masquerades as SGD, EUR, etc. Spillovers
 // on playable currencies are deliberately much smaller than local index changes.
 let v=zero();const add=(c,x)=>v[C.indexOf(c)]+=x;
 const force=economic*(direct?.98:.12);
 add(curr,-force);add('USD',force*(cc==='US'?-.15:.34));add('CHF',force*.31);add('JPY',force*.19);
 if(region==='asi'){add('AUD',-force*.64);add('NZD',-force*.33)}
 if(region==='lat'){add('AUD',-force*.24);add('SGD',-force*.11)}
 if(region==='eur'){add('GBP',-force*.26);add('CHF',force*.30)}
 const indexScale=direct?.9:.19;
 v.splice(9,8,-economic*indexScale,-economic*indexScale*(region==='asi'?1.35:.58),economic*(sum>1?1.3:.81),-economic*(region==='mea'?.16:.07),-clamp(45+economic*2+dep*4,20,1350),economic*(sum*.21+.67),economic*(direct?.48:.14),clamp((price*.08-slow*.24-economic*.055)*(direct?1:.35),-26,18));
 let curve=(mask&4)?(sum>1?'double':'grind'):(mask&2?'gap':'step');
 let prof=shape[curve].slice();prof[1]=clamp(prof[1]+accel*.002+nextDep*.001,0.06,1.22);
 prof[2]=clamp(prof[2]-bounce*.011+nextDep*.001,0.06,1.36);
 prof[3]=clamp(prof[3]-bounce*.012-disinfl*.002,0.05,.91);
 const q=ri(clamp(8+(sum*4)+economic*(direct?.46:.08),8,96)),t1=clamp(3+sum+ri(Math.abs(slow)*.21),3,15),
 t2=clamp(t1+5+ri(Math.max(0,accel)*.09+Math.abs(bounce)*.2),t1+5,32),end=t2+12+ri(clamp(price*.13+Math.max(0,nextDep)*.19,0,25));
 const funding=dep>22?'外貨調達の割高感が強い':price>22?'インフレが融資条件に波及':slow>5?'景気減速で借り換え需要が増す':g1!==null&&g1>4?'成長を保つ業種と金融の需給が乖離':'短期資金の厚みが減る';
 const second=accel>9?'物価加速を警戒':nextDep>25?'為替ヘッジの需要が残る':bounce< -4?'景気の二段下げに警戒':disinfl>9?'物価圧力後退の兆し':bounce>4?'景気反発の持続性が焦点':'信用リスクの見極めが続く';
 const response=(mask&4)?(dep>22?'返済・外貨調達条件への対応を市場が見極める':'予算・債務対応への期待と不安が交錯'):(mask&1)?(slow>4?'資金供給・引締めのバランスに注目':'金融監督と資金繰り支援の見通しを点検'):(price>18?'物価と為替への対応を市場が見極める':'外貨供給・為替政策への対応観測が浮上');
 const a=(mask&1)?'金融機関の資金調達に圧力':(mask&2)?'現地通貨の売り圧力が強まる':'政府の資金繰りに懸念';
 const b=(mask&4)?'国債保有者のリスク評価が変化':(mask&2)?'外貨調達コストの差が広がる':'与信条件の見直しが進む';
 const c=(g1!==null&&g2!==null&&g2>g1+.5)?'景気持ち直しを意識し、売りが一部後退':(i1!==null&&i2!==null&&i2>i1+1)?'物価上昇の余波で、買い戻しは限定的':'危機の余波が残り、注文の厚みにばらつき';
 return {id:cc+'-'+year,year,name:name+'・'+types[mask],src:WB,cc,region,mask,obs,via:(direct?'直接：':'間接：')+curr+' / '+channel,
  lines:[name+'：'+a,b+'。'+funding+'／'+channel+'を点検',response,second+'。'+c],responseLabel:'対応観測（模擬）',v:v.map(x=>ri(x*100)/100),p:prof,t1,t2,end,width:q,shape:curve,base:'年次事実を基にした模擬速報'};
}
function special(row){
 const [id,year,name,...z]=row,[a,b,c,src,k,fx,ix,width,response,gold,yieldBP]=z,v=vector(fx);v.splice(9,8,...ix,gold,yieldBP);
 return {id,year,name,src,lines:[a,b,response,c],responseLabel:'当局・市場対応（模擬）',v,p:shape[k].slice(),t1:({break:5,step:8,grind:11,double:10,gap:3,relief:7,whip:5,reverse:5})[k],
 t2:({break:22,step:19,grind:29,double:26,gap:17,relief:22,whip:16,reverse:20})[k],end:({break:45,step:49,grind:64,double:71,gap:52,relief:47,whip:35,reverse:46})[k],
 width,shape:k,via:'直接・波及：'+fx.split(' ').map(x=>x.split(':')[0]).join(' / '),base:'個別史料に基づく模擬速報'};
}
const profiles=REG.map(regional).concat(SP.map(special)).map(p=>({...p,t3:p.t2+Math.max(4,Math.round((p.end-p.t2)*.58))}));
const int=(n,l,h)=>Number.isSafeInteger(n)&&n>=l&&n<=h;
const indexOfCurrency=Object.fromEntries(C.map((s,i)=>[s,i]));
// Seed-only shuffle; position, size, balance, leverage, submitted orders and device never participate.
function deck(seed){const d=Array.from({length:N},(_,i)=>i);for(let i=N-1;i>0;i--){const j=hash(seed,i,192)%(i+1);[d[i],d[j]]=[d[j],d[i]]}return d}
function tape(seed,activationTick){
 if(!int(seed,1,4294967295)||!int(activationTick,0,maxTick))throw Error('event tape seed/activation');
 const d=deck(seed),segments=new Map(),anchors=[zero()];let recentTick=-1,recentFrame;
 function spec(k){let q=segments.get(k);if(q)return q;
  // Quiet windows, random within-window start and independent residual amplitude; no forecast from news API.
  const r=hash(seed,k,3),p=profiles[d[k%N]],on=hash(seed,k,9)%100>=24, caution=hash(seed,k,53)%100<49;
  q={p,on,caution,cautionAt:activationTick+k*span+3+hash(seed,k,54)%5,start:activationTick+k*span+11+r%105,amplitude:(84+hash(seed,k,5)%32)/100,carry:(86+hash(seed,k,7)%26)/100};
  if(segments.size>=512)segments.delete(segments.keys().next().value);segments.set(k,q);return q
 }
 function bounded(x,j){return clamp(x,j===16?-325:-3900,j===16?400:j>=9?7000:3900)}
 function endpoint(l,q,j){return ri(bounded(l+(q.on?q.p.v[j]*q.amplitude*q.p.p[3]*q.carry:0),j))}
 function bump(l,q){if(q.on)for(let i=0;i<17;i++)l[i]=endpoint(l[i],q,i);return l}
 // Price effects can persist after a headline. No forced return to the pre-event quote.
 // Sparse block checkpoints only; random-access charts do not mutate the simulated market or save.
 let lastSlot=-1,lastOpening;
 function opening(k){if(k===lastSlot)return lastOpening;if(k===lastSlot+1&&lastSlot>=0){lastOpening=bump(lastOpening.slice(),spec(lastSlot));lastSlot=k;if(k%64===0&&anchors.length===k/64)anchors.push(lastOpening.slice());return lastOpening}
 const b=Math.floor(k/64);while(anchors.length<=b){let l=anchors.at(-1).slice(),a=(anchors.length-1)*64;for(let i=a;i<a+64;i++)bump(l,spec(i));anchors.push(l)}
 let l=anchors[b].slice();for(let i=b*64;i<k;i++)bump(l,spec(i));lastOpening=l;lastSlot=k;return l
 }
 function stateAt(t){
 if(!int(t,0,maxTick))throw Error('market tick');
 if(t===recentTick)return recentFrame;
 let l=zero(),width=0,depth=null,age=-1;
 if(t>activationTick){const k=Math.floor((t-activationTick)/span),q=spec(k),pre=opening(k);l=pre.slice();
 if(q.caution&&t>=q.cautionAt&&t-q.cautionAt<9&&(!q.on||t<q.start)){width=2;depth=[1,1,1,1,1,1,1,1,1];l[14]=bounded(l[14]+8,14)}
 if(q.on&&t>=q.start){age=t-q.start;const p=q.p;let factor;
 if(age===0){factor=p.p[0]}else if(age<p.t1){factor=lerp(p.p[0],p.p[1],age/p.t1)}
 else if(age<p.t2){factor=lerp(p.p[1],p.p[2],(age-p.t1)/(p.t2-p.t1))}
 else if(age<p.end){factor=lerp(p.p[2],p.p[3]*q.carry,(age-p.t2)/(p.end-p.t2))}
 else{factor=p.p[3]*q.carry}
 if(age<p.end){const vol=(1-age/p.end)*Math.min(.105,p.width*.0008);factor+=(hash(seed,t,181)%2001-1000)/1000*vol; width=ri(p.width*Math.pow(1-age/p.end,1.8));depth=p.v.slice(0,9)}
 for(let i=0;i<17;i++)l[i]=age>=p.end?endpoint(pre[i],q,i):ri(bounded(pre[i]+p.v[i]*q.amplitude*factor,i));
 }}
 const res={tick:t,levels:l,wide:width,depth};
 recentTick=t;recentFrame=res;return res
 }
 function frame(t){const f=stateAt(t);return Object.freeze({tick:t,levels:Object.freeze(f.levels.slice()),wide:f.wide,depth:f.depth?Object.freeze(f.depth.slice()):null,bulletin:bulletin(t),indices:Object.freeze(I.map((n,i)=>Object.freeze({name:n+'（ゲーム）',value:i===7?(410+f.levels[16])/100:(10000+f.levels[9+i])/100,unit:i===7?'%':'index'})))})}
 function lerp(a,b,x){return a+(b-a)*x}
 function bulletin(t){if(!int(t,0,maxTick))throw Error('market tick');if(t<=activationTick)return null;let k=Math.floor((t-activationTick)/span);
 // Only already published headlines. A quiet slot retains the last public bulletin.
 for(;k>=0;k--){const q=spec(k);if(q.on&&q.start<=t){const p=q.p,a=t-q.start,phase=a>=p.t3?3:a>=p.t2?2:a>=p.t1?1:0;
 return Object.freeze({key:p.id+'@'+q.start+':'+phase,event:p.id,onset:q.start,tick:q.start+[0,p.t1,p.t2,p.t3][phase],originYear:p.year,eventName:p.name,
 title:p.lines[phase],phase:['速報','続報',p.responseLabel,'余波'][phase],label:p.base,via:p.via,affected:Object.freeze(C.map((c,i)=>[c,Math.abs(p.v[i])]).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]).map(x=>x[0])),source:p.src})}
 if(q.caution&&q.cautionAt<=t)return Object.freeze({key:'caution@'+q.cautionAt,event:null,tick:q.cautionAt,originYear:null,eventName:null,title:'市場：気配値の厚みが低下。通常の市場警戒',phase:'警戒',label:'ゲーム内市場観測',via:'発生後の観測のみ',affected:Object.freeze([]),source:null});
 }return null}
 function coeff(pair,f){const p=pair.split('/'),a=indexOfCurrency[p[0]],b=indexOfCurrency[p[1]];if(a===undefined||b===undefined||a===b)throw Error('pair');return [a,b]}
 function adjMid(pair,mid,t){if(!int(mid,1,1e9))throw Error('mid');const f=stateAt(t),[a,b]=coeff(pair,f);return Math.max(1,ri(mid*(10000+f.levels[a])/(10000+f.levels[b])))}
 function addWidth(pair,mid,t){const f=stateAt(t),[a,b]=coeff(pair,f);if(!f.wide||!f.depth)return 0;
 const mx=Math.max(1,...f.depth.map(Math.abs)),ex=Math.max(Math.abs(f.depth[a]),Math.abs(f.depth[b]))/mx;
 return Math.max(0,ri(mid*f.wide*ex/10000))}
 return Object.freeze({frameAt:frame,latestNews:bulletin,adjustMid:adjMid,extraSpread:addWidth})
}
function describe(id){const p=profiles.find(p=>p.id===id);return p&&Object.freeze({id:p.id,name:p.name,year:p.year,source:p.src,via:p.via,attribution:p.base,indicators:p.obs?Object.freeze(p.obs.slice()):null})}
return Object.freeze({createTape:tape,describe,version:2,count:N,regionalCount:REG.length,scriptedCount:SP.length});
})();
function makeCore(tape){
'use strict';
const LEGACY_PAIRS=Object.freeze(['USD/JPY','EUR/USD','GBP/JPY']), PAIRS=Object.freeze(["USD/JPY","EUR/USD","GBP/JPY","GBP/USD","AUD/USD","NZD/USD","USD/CAD","USD/CHF","EUR/JPY","EUR/GBP","EUR/AUD","EUR/NZD","EUR/CAD","EUR/CHF","GBP/AUD","GBP/NZD","GBP/CAD","GBP/CHF","AUD/JPY","AUD/NZD","AUD/CAD","AUD/CHF","NZD/JPY","NZD/CAD","NZD/CHF","CAD/JPY","CAD/CHF","CHF/JPY","USD/SGD","SGD/JPY"]), LEVERAGE=Object.freeze([1,2,3,5,10,15,20,25]), SIZES=Object.freeze([100,1000,10000]);
const LIMIT=1e12,START=17280,MAXT=10_000_000,STEP=15,EPOCH=Date.UTC(2026,0,5,0,0)/1000;
const int=(n,lo=0,hi=LIMIT)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const sameKeys=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===ks.split(' ').sort().join(',');
const roundDiv=(a,b)=>{let n=BigInt(a),d=BigInt(b);return Number((n<0n?-1n:1n)*(((n<0n?-n:n)*2n+d)/(2n*d)))};
const ceilDiv=(a,b)=>Number((BigInt(a)+BigInt(b)-1n)/BigInt(b));
function hash(seed,i,axis){let n=(seed^Math.imul(i+991,1597334677)^Math.imul(axis+5,3812015801))>>>0;n^=n>>>16;n=Math.imul(n,2246822507);n^=n>>>13;n=Math.imul(n,3266489909);return (n^n>>>16)>>>0}
function noise(s,t,axis,period,amp){const k=Math.floor(t/period),f=t%period,a=hash(s,k,axis)%2001-1000,b=hash(s,k+1,axis)%2001-1000;return Math.round((a*(period-f)+b*f)*amp/(period*1000))}
const STORIES=[
 ['米国','米雇用統計','米雇用者数、予想を上回る','米雇用者数、予想に届かず',0],
 ['欧州','ユーロ圏物価','消費者物価の伸びが加速','消費者物価の伸びが鈍化',1],
 ['英国','英中銀会合','英中銀が追加引き締めを示唆','英中銀が利下げ余地に言及',2],
 ['日本','日銀会合','日銀が追加利上げを示唆','日銀が緩和継続を示唆',3]
];
const span=160,first=START+12;
function event(seed,k){const h=hash(seed,k,87),s=STORIES[h%4],dir=(h&8)?1:-1,shock=(h>>>12)%131===0;return {tick:first+k*span,area:s[0],name:s[1],title:(dir>0?s[2]:s[3])+(shock?'：流動性が急低下':''),axis:s[4],direction:dir,amplitude:shock?600+(h>>>8)%121:13+((h>>>8)%31)}}
function news(seed,t){const k=Math.floor((t-first)/span);return {published:event(seed,k),nextName:event(seed,k+1).name,nextTick:first+(k+1)*span}}
function fxImpulse(e,t,axis){const age=t-e.tick;if(age<0||age>=span)return 0;const exposure=e.axis===axis?1:e.axis===3?-1:0;return exposure*e.direction*e.amplitude*(span-age)/span}
function bases(seed,t){
 const k=Math.floor((t-first)/span),e=event(seed,k);
 return [153428,159821,194572].map((p,j)=>Math.round(p*(1+fxImpulse(e,t,j)/10000)+noise(seed,t,j*6,2048,950)+noise(seed,t,1+j*6,135,350)+noise(seed,t,2+j*6,19,95)+noise(seed,t,3+j*6,3,19)+noise(seed,t,4+j*6,1,5)));
}
/* Shared numerator: integer milli-JPY per unit. The first three generator axes
   and old displayed quotes are immutable: every published v2 journal remains valid.
   Added anchors are invented for the game, NOT ECB or live market data. */
const CURRENCIES=Object.freeze(['USD','EUR','GBP','AUD','NZD','CAD','CHF','SGD','JPY']);
const GAME_ANCHORS=Object.freeze([153428,159821,194572,101000,94000,113000,170500,114500,1000]);
const currencyIndex=Object.freeze(Object.fromEntries(CURRENCIES.map((x,i)=>[x,i])));
const pairIndices=Object.freeze(Object.fromEntries(PAIRS.map(p=>[p,Object.freeze(p.split('/').map(c=>currencyIndex[c]))])));
const expanded=p=>!LEGACY_PAIRS.includes(p);
const allowedPair=(pair,v)=>v>=3?PAIRS.includes(pair):LEGACY_PAIRS.includes(pair);
const digits=p=>p.endsWith('/JPY')?3:5;
// Each quote needs only its two currencies. No need to generate six unrelated
// price trajectories for each candle; the indexed factors are exactly the full vector.
const marketEvent=(seed,t)=>event(seed,Math.floor((t-first)/span));
function marketYenRaw(seed,t,j,e){
 const p=GAME_ANCHORS[j];if(j===8)return p;
 return Math.round(p*(1+fxImpulse(e,t,j<3?j:j+1)/10000)+noise(seed,t,j*6,2048,950)+noise(seed,t,1+j*6,135,350)+noise(seed,t,2+j*6,19,95)+noise(seed,t,3+j*6,3,19)+noise(seed,t,4+j*6,1,5));
}
// Optional one-off historical scenario. Only the CHF common yen factor changes.
const SNB_ID='snb20150115',SNB_WAIT=36,SNB_RECOVERY=180,SNB_WIDE=24,SNB_MAX_LEV=3,SNB_MAX_SIZE=1000;
function sameScenario(a,b){if(a===undefined||b===undefined)return a===b;return sameKeys(a,'id armedAt seq priorVersion')&&sameKeys(b,'id armedAt seq priorVersion')&&['id','armedAt','seq','priorVersion'].every(k=>a[k]===b[k])}
function scenarioValid(s,t,seq,v){return sameKeys(s,'id armedAt seq priorVersion')&&s.id===SNB_ID&&int(s.armedAt,START,Math.min(t,MAXT-SNB_WAIT-SNB_RECOVERY))&&int(s.seq,1,seq)&&([2,3].includes(s.priorVersion)||v===5&&s.priorVersion===5)}
function scenarioInfo(a){const s=a?.scenario,t=a?.tick??START;if(!s)return {phase:'idle',remaining:0};const shock=s.armedAt+SNB_WAIT,age=t-shock;return {phase:t===s.armedAt?'armed':age<0?'prelude':age<SNB_WIDE?'shock':age<SNB_RECOVERY?'recovery':'completed',remaining:Math.max(0,shock-t)}}
function canArm(a){return !!a&&[2,3,5].includes(a.v)&&!a.scenario&&!a.pending&&!a.position&&!a.debt&&a.tick<=MAXT-SNB_WAIT-SNB_RECOVERY}
function requireArm(a,c){if(!sameKeys(c,'type id')||c.type!=='scenario'||c.id!==SNB_ID||!canArm(a))throw Error('建玉・予約・不足金のない未参加口座だけでシナリオを開始できます')}
// One pre-announced game-broker rule for NEW CHF orders. Historical positions
// are validated using their original entry tick, so closing/holding is unchanged.
function orderLimits(scenario,t,pair){
 const restricted=!!scenario&&t>=scenario.armedAt&&t<scenario.armedAt+SNB_WAIT+SNB_RECOVERY&&pair.split('/').includes('CHF');
 return {restricted,maxLev:restricted?SNB_MAX_LEV:LEVERAGE.at(-1),maxSize:restricted?SNB_MAX_SIZE:SIZES.at(-1)};
}
const waiting=a=>!!a.scenario&&a.tick===a.scenario.armedAt;
function marketYen(seed,t,j,e,scenario){
 const regular=marketYenRaw(seed,t,j,e);
 if(j!==currencyIndex.CHF||!scenario||t<=scenario.armedAt)return regular;
 const age=t-scenario.armedAt-SNB_WAIT;if(age>=SNB_RECOVERY)return regular;
 const euro=marketYenRaw(seed,t,currencyIndex.EUR,e);
 if(age<0){const floor=120080+hash(seed,t,97)%160;return Math.floor(euro*100000/floor)}
 const generatedGap=90500+hash(seed,scenario.armedAt,98)%10501;
 const strong= Math.round(euro*100000/generatedGap);
 return Math.round((strong*(SNB_RECOVERY-age)+regular*age)/SNB_RECOVERY);
}
function marketBases(seed,t,scenario){const e=marketEvent(seed,t);return GAME_ANCHORS.map((_,j)=>{const raw=marketYen(seed,t,j,e,scenario);return tape&&j!==8?tape.adjustMid(CURRENCIES[j]+'/JPY',raw,t):raw})}
function rawMidAt(seed,t,p,scenario){
 if(!expanded(p))return mid(bases(seed,t),p);
 const [a,b]=pairIndices[p],e=marketEvent(seed,t);return Math.round(marketYen(seed,t,a,e,scenario)*10**digits(p)/marketYen(seed,t,b,e,scenario));
}
function midAt(seed,t,p,scenario){const m=rawMidAt(seed,t,p,scenario);return tape?tape.adjustMid(p,m,t):m}
function mid(base,p){
 if(p==='EUR/USD')return Math.round(base[1]*1e5/base[0]);
 if(p==='GBP/JPY')return base[2];
 if(p==='USD/JPY')return base[0];
 const [u,v]=p.split('/').map(c=>currencyIndex[c]);
 if(u===undefined||v===undefined||!Number.isSafeInteger(base[u])||!Number.isSafeInteger(base[v]))throw Error('pair');
 return Math.round(base[u]*10**digits(p)/base[v]);
}
function quote(seed,t,p,scenario){if(!PAIRS.includes(p))throw Error('pair');const m=midAt(seed,t,p,scenario),recent=(t-first+span*1e6)%span<6,spread=(expanded(p)?Math.max(3,Math.ceil(m*12/100000)):p==='EUR/USD'?9:p==='GBP/JPY'?19:9)+(recent?8:0);const age=scenario?t-scenario.armedAt-SNB_WAIT:-1,wide=p.includes('CHF')&&age>=0&&age<SNB_WIDE?Math.ceil(m*400*(SNB_WIDE-age)/(10000*SNB_WIDE)):0,full=spread+wide+(tape?tape.extraSpread(p,m,t):0);return {mid:m,bid:m-Math.floor(full/2),ask:m+Math.ceil(full/2),tick:t}}
function candles(seed,p,end,minutes,count,scenario){if(!PAIRS.includes(p)||![1,5,15,30,60].includes(minutes)||!int(count,1,250)||!int(end,0,MAXT))throw Error('chart');const size=minutes*60/STEP,n=Math.floor(end/size),out=[];for(let k=Math.max(0,n-count+1);k<=n;k++){const first=k*size,last=Math.min(end,first+size-1);let o=0,h=-Infinity,l=Infinity,c=0;for(let i=first;i<=last;i++){c=midAt(seed,i,p,scenario);if(i===first)o=c;if(c>h)h=c;if(c<l)l=c}out.push({tick:first,last,open:o,high:h,low:l,close:c})}return out}
function requireFree(save){if(!save||save.version!==5||save.gameMode!=='free'||!int(save.walletYen)||!int(save.day,1,1000000)||(Object.hasOwn(save,'lifeSavings')&&!int(save.lifeSavings))||(Object.hasOwn(save,'cashLedger')&&!Array.isArray(save.cashLedger)))throw Error('自由生活V5の財布だけを使用できます')}
function create(save,seed,run){requireFree(save);if(Object.hasOwn(save,'junTradeV1')||!int(seed,1,0xffffffff)||typeof run!=='string'||!/^([0-9a-f]{24})$/.test(run))throw Error('既存または不正な口座');return {...save,junTradeV1:{v:2,anchor:{seq:0,rev:0,cuts:0,tick:START,funding:0,realized:0,cash:0,debt:0,position:null},run,seed,rev:0,tick:START,cash:0,debt:0,funding:0,realized:0,position:null,seq:0,journal:[]}}}
const rates=(seed,t,c,scenario)=>{if(c==='JPY')return [1000,1000];const q=quote(seed,t,c+'/JPY',scenario);return [q.bid,q.ask]};
const yenScale=p=>BigInt(10**digits(p))*1000n;
function pnl(seed,t,p,scenario){if(!p)return 0;const q=quote(seed,t,p.pair,scenario),exit=p.side===1?q.bid:q.ask;const raw=BigInt(exit-p.entry)*BigInt(p.size)*BigInt(p.side),[sell,buy]=rates(seed,t,p.pair.slice(-3),scenario);return roundDiv(raw*BigInt(raw<0?buy:sell),yenScale(p.pair))}
function estimate(seed,t,pair,side,size,lev,scenario){if(!PAIRS.includes(pair)||![1,-1].includes(side)||!SIZES.includes(size)||!LEVERAGE.includes(lev))throw Error('注文条件が不正');const limits=orderLimits(scenario,t,pair);if(size>limits.maxSize||lev>limits.maxLev)throw Error('SNB再現中のCHF新規注文は最大3倍・1,000通貨です。');const q=quote(seed,t,pair,scenario),entry=side===1?q.ask:q.bid;const gross=BigInt(entry)*BigInt(size);const margin=ceilDiv(gross*BigInt(rates(seed,t,pair.slice(-3),scenario)[1]),yenScale(pair)*BigInt(lev));return {pair,side,size,lev,entry,margin,at:t}}
function metrics(a){let unrealized=pnl(a.seed,a.tick,a.position,a.scenario),equity=a.cash-a.debt+unrealized,margin=a.position?.margin||0;return {unrealized,equity,margin,free:equity-margin,bp:margin?Number((BigInt(equity)*10000n-(equity<0?BigInt(margin)-1n:0n))/BigInt(margin)):null}}
// Game broker rule. Amounts are integer JPY; round the 1% reserve upward.
function withdrawal(a){const m=metrics(a),reserve=m.margin?ceilDiv(m.margin,100):0;return {reserve,available:a.debt?0:Math.max(0,Math.min(a.cash,m.equity-m.margin-reserve))}}
function equalP(x,y){if(x===null||y===null)return x===y;return !!x&&!!y&&['pair','side','size','lev','entry','margin','at','order'].every(k=>x[k]===y[k])}
function validP(p,seed,now,seq,v,sc){if(p===null)return true;if(!p||!allowedPair(p.pair,sc&&p.order<sc.seq?sc.priorVersion:v)||sc&&(p.order===sc.seq||p.order>sc.seq&&p.at<=sc.armedAt||p.order<sc.seq&&p.at>sc.armedAt)||!sameKeys(p,'pair side size lev entry margin at order')||!int(p.at,START,now)||!int(p.order,1,seq))return false;try{const x=estimate(seed,p.at,p.pair,p.side,p.size,p.lev,sc&&p.order<sc.seq?undefined:sc);return Object.keys(x).every(k=>x[k]===p[k])}catch{return false}}
// One pending entry OR a whole-position exit; market time only.
// No extra capital, no reserved margin balance, no multiple orders.
const TTL=Object.freeze([20,80,240]),MAX_TARGET=1e9,PC='id intent kind pair side size lev position target created expires';
function targetPrice(text,pair){if(!PAIRS.includes(pair)||typeof text!=='string'||!/^\d{1,9}(?:\.\d{1,5})?$/.test(text))throw Error('価格を正の数値で入力してください');const [whole,frac='']=text.split('.'),d=digits(pair);if(frac.length>d)throw Error('価格の小数は'+d+'桁以内です');const value=Number(BigInt(whole)*10n**BigInt(d)+BigInt(frac.padEnd(d,'0')||'0'));if(!int(value,1,MAX_TARGET))throw Error('価格が範囲外です');return value}
const orderScenario=(d,sc)=>sc&&d.id<sc.seq?undefined:sc;
function execPrice(seed,t,p,sc){const q=quote(seed,t,p.pair,sc);return p.side===1?q.ask:q.bid}
function triggered(d,price){return d.kind==='limit'?(price-d.target)*d.side<=0:(price-d.target)*d.side>=0}
function samePending(a,b){if(a===null||b===null)return a===b;return sameKeys(a,PC)&&sameKeys(b,PC)&&PC.split(' ').every(k=>a[k]===b[k])}
function pendingShape(p,seed,t,seq,sc,pos){
 if(p===null)return true;
 if(!sameKeys(p,PC)||!int(p.id,1,seq)||!['entry','exit'].includes(p.intent)||!['limit','stop'].includes(p.kind)||!PAIRS.includes(p.pair)||![1,-1].includes(p.side)||!SIZES.includes(p.size)||!LEVERAGE.includes(p.lev)||!int(p.target,1,MAX_TARGET)||!int(p.created,START,t)||!int(p.expires,t+1,MAXT)||!TTL.includes(p.expires-p.created))return false;
 const market=orderScenario(p,sc);if(triggered(p,execPrice(seed,p.created,p,market)))return false;
 if(p.intent==='entry'){if(pos||p.position!==null)return false;try{estimate(seed,p.created,p.pair,p.side,p.size,p.lev,market)}catch{return false}}
 else if(!pos||p.position!==pos.order||p.pair!==pos.pair||p.side!==-pos.side||p.size!==pos.size||p.lev!==pos.lev)return false;
 return true
}
function pendingDraft(a,c){
 const modify=c.type==='replace-reserve',keys='type intent kind pair side size lev position target ttl'+(modify?' reserveId':'');
 if(!sameKeys(c,keys)||!['reserve','replace-reserve'].includes(c.type)||!TTL.includes(c.ttl))throw Error('予約注文条件が不正です');
 if(modify?(!a.pending||c.reserveId!==a.pending.id):!!a.pending)throw Error('予約が変わりました。先に取消または変更してください');
 if(waiting(a))throw Error('次の市場tickから予約できます');
 const {intent,kind,pair,side,size,lev,position,target}=c,d={id:a.seq+1,intent,kind,pair,side,size,lev,position,target,created:a.tick,expires:a.tick+c.ttl};
 if(intent==='entry'&&PAIRS.includes(pair)&&[1,-1].includes(side)&&SIZES.includes(size)&&LEVERAGE.includes(lev))estimate(a.seed,a.tick,pair,side,size,lev,a.scenario);
 if(!pendingShape(d,a.seed,a.tick,d.id,a.scenario,a.position))throw Error('予約価格は現在の約定側より有利な指値、または逆側の逆指値にしてください。数量・期限も確認してください');
 if(intent==='entry'){if(a.debt)throw Error('不足金を先に返済してください');const x=estimate(a.seed,a.tick,pair,side,size,lev,a.scenario);if(a.cash+pnl(a.seed,a.tick,x,a.scenario)<x.margin)throw Error('現在の見積証拠金が不足しています')}
 return d
}
function pendingAction(a,seed,t,sc){
 const d=a.pending;if(!d||t<=d.created)return null;
 if(a.position&&metrics({...a,seed,tick:t,scenario:sc}).equity<a.position.margin)return 'cut';
 if(t>=d.expires)return 'reserve-expire';
 const market=orderScenario(d,sc),price=execPrice(seed,t,d,market);if(!triggered(d,price))return null;
 if(d.intent==='exit')return 'reserve-close';
 try{const p=estimate(seed,t,d.pair,d.side,d.size,d.lev,market);return !a.position&&!a.debt&&a.cash+pnl(seed,t,p,market)>=p.margin?'reserve-open':'reserve-reject'}catch{return 'reserve-reject'}
}
function firstPending(a,seed,through,sc){if(!a.pending)return null;for(let t=a.tick+1;t<=Math.min(through,a.pending.expires);t++){const kind=pendingAction(a,seed,t,sc);if(kind)return {tick:t,kind}}return null}
function fillInfo(d,seed,t,sc,position){const price=execPrice(seed,t,d,orderScenario(d,sc));return {pending:{...d},price,slippage:((price-d.target)*d.side)||0,...(position?{position:{...position}}:{})}}
const autoKind=k=>['reserve-open','reserve-close','reserve-expire','reserve-reject'].includes(k);
function equalFill(x,y){return sameKeys(x,Object.keys(y).join(' '))&&samePending(x.pending,y.pending)&&x.price===y.price&&x.slippage===y.slippage&&(!y.position||equalP(x.position,y.position))}
function replayEntry(prev,j,seed,now,v,sc){const fail=()=>{throw Error('取引記録・建玉・残高が一致しません')};if(!sameKeys(j,'id rev tick kind amount wallet bank cash debt pair opened order')||j.id!==prev.seq+1||!int(j.tick,prev.tick,now)||!int(j.amount,-LIMIT,LIMIT)||!int(j.wallet)||!int(j.bank)||!int(j.cash)||!int(j.debt))return fail();let f=prev.funding,r=prev.realized,p=prev.position,d=prev.pending??null,orderStart=prev.orderStart??0,auto=prev.auto??0;const due=v===5?firstPending(prev,seed,j.tick,sc):null;if(due&&(due.tick!==j.tick||due.kind!==j.kind)||!due&&autoKind(j.kind))return fail();const trade=allowedPair(j.pair,sc&&j.id<sc.seq?sc.priorVersion:v);let archived=prev.scenario;if(sc&&!sameScenario(archived,prev.seq>=sc.seq?sc:undefined))return fail();
 if(sc&&(j.id<sc.seq&&j.tick>sc.armedAt||j.id>sc.seq&&j.tick<sc.armedAt||j.id===sc.seq&&j.kind!=='scenario'))return fail();
 if(['deposit','withdraw','bank-in','bank-out'].includes(j.kind)){if(j.opened!==null||j.amount<=0)return fail();const sign=j.kind==='deposit'||j.kind==='bank-in'?1:-1;
  const held=sign<0&&p;if(held?(j.order!==p.order||j.pair!==p.pair):(j.order!==null||j.pair!==''))return fail();
  if(sign<0&&j.amount>withdrawal({...prev,seed,tick:j.tick,scenario:sc}).available)return fail();f+=sign*j.amount}
 else if(j.kind==='scenario'){if(!sc||j.id!==sc.seq||j.tick!==sc.armedAt||p||d||prev.debt||j.order!==null||!sameScenario(j.opened,sc)||j.pair!==''||j.amount!==0)return fail();archived=sc}
 else if(j.kind==='seizure'||j.kind==='debt-relief'){const adjustment=-prev.cash+(j.kind==='debt-relief'?prev.debt:0);if(p||j.order!==null||j.opened!==null||j.pair!==''||j.amount!==adjustment)return fail();f+=adjustment;d=null}
 else if(j.kind==='open'){if(p||d||prev.debt||sc&&j.id>sc.seq&&j.tick===sc.armedAt||!trade||!j.opened||j.amount!==0||!validP(j.opened,seed,j.tick,j.id,v,sc)||j.opened.at!==j.tick||j.opened.order!==j.id||j.order!==j.id||j.opened.pair!==j.pair||prev.cash+pnl(seed,j.tick,j.opened,sc)<j.opened.margin)return fail();p=j.opened}
 else if(j.kind==='close'||j.kind==='cut'){if(!p||j.opened!==null||p.order!==j.order||p.pair!==j.pair||pnl(seed,j.tick,p,sc)!==j.amount||(j.kind==='cut'&&prev.cash-prev.debt+j.amount>=p.margin))return fail();r+=j.amount;p=null;d=null}
 else if(j.kind==='reserve'||j.kind==='replace-reserve'){
  const n=j.opened,change=j.kind==='replace-reserve';if(v!==5||change&&!d||!change&&d||j.amount!==0||!n||n.id!==j.id||n.created!==j.tick||j.pair!==n.pair||j.order!==(change?d.id:j.id)||sc&&j.id>sc.seq&&j.tick===sc.armedAt||!pendingShape(n,seed,j.tick,j.id,sc,p))return fail();
  if(n.intent==='entry'){if(prev.debt)return fail();const m=orderScenario(n,sc),x=estimate(seed,j.tick,n.pair,n.side,n.size,n.lev,m);if(prev.cash+pnl(seed,j.tick,x,m)<x.margin)return fail()}
  if(!orderStart){if(change)return fail();orderStart=j.id}d={...n}
 }
 else if(j.kind==='cancel-reserve'){if(v!==5||!d||j.order!==d.id||j.pair!==d.pair||j.amount!==0||j.opened!==null)return fail();d=null}
 else if(j.kind==='reserve-expire'||j.kind==='reserve-reject'){if(v!==5||!d||!due||j.order!==d.id||j.pair!==d.pair||j.amount!==0||!samePending(j.opened,d))return fail();d=null;auto++}
 else if(j.kind==='reserve-open'){
  if(v!==5||!d||!due||d.intent!=='entry'||p||prev.debt||j.order!==d.id||j.pair!==d.pair||j.amount!==0)return fail();
  const m=orderScenario(d,sc),x={...estimate(seed,j.tick,d.pair,d.side,d.size,d.lev,m),order:j.id};
  if(!equalFill(j.opened,fillInfo(d,seed,j.tick,sc,x))||!validP(x,seed,j.tick,j.id,v,sc)||prev.cash+pnl(seed,j.tick,x,m)<x.margin)return fail();p=x;d=null;auto++
 }
 else if(j.kind==='reserve-close'){
  if(v!==5||!d||!due||d.intent!=='exit'||!p||j.order!==d.id||j.pair!==d.pair||!equalFill(j.opened,fillInfo(d,seed,j.tick,sc))||pnl(seed,j.tick,p,sc)!==j.amount)return fail();
  r+=j.amount;p=null;d=null;auto++
 }
 else return fail();
 const net=f+r,cuts=prev.cuts+(j.kind==='cut'?1:0);if(!int(j.rev,prev.rev+1,Number.MAX_SAFE_INTEGER)||j.rev!==j.tick-START+j.id-cuts-auto||!int(f,-LIMIT,LIMIT)||!int(r,-LIMIT,LIMIT)||j.cash!==Math.max(0,net)||j.debt!==Math.max(0,-net))return fail();return {seq:j.id,rev:j.rev,cuts,tick:j.tick,funding:f,realized:r,cash:j.cash,debt:j.debt,position:p,...(archived?{scenario:{...archived}}:{}),...(v===5?{pending:d?{...d}:null,orderStart,auto}:{})}}
function validate(save){requireFree(save);const a=save.junTradeV1,fail=()=>{throw Error('口座の形式または残高が一致しません。上書きしません')},v5=a?.v===5,hasScenario=!!a&&Object.hasOwn(a,'scenario');if(!sameKeys(a,'v run seed rev tick cash debt funding realized position seq journal anchor'+(a?.v===4||v5&&hasScenario?' scenario':'')+(v5?' pending orderStart':''))||![2,3,4,5].includes(a.v)||hasScenario&&!scenarioValid(a.scenario,a.tick,a.seq,a.v)||a.v===4&&!hasScenario||v5&&(!int(a.orderStart,1,a.seq)||!pendingShape(a.pending,a.seed,a.tick,a.seq,a.scenario,a.position)||a.pending&&(a.pending.id<a.orderStart||a.pending.intent==='entry'&&a.debt))||typeof a.run!=='string'||!/^[0-9a-f]{24}$/.test(a.run)||!int(a.seed,1,0xffffffff)||!int(a.rev,0,Number.MAX_SAFE_INTEGER)||!int(a.tick,START,MAXT)||!int(a.cash)||!int(a.debt)||!int(a.funding,-LIMIT,LIMIT)||!int(a.realized,-LIMIT,LIMIT)||a.cash-a.debt!==a.funding+a.realized||a.cash&&a.debt||!int(a.seq,0,a.rev)||!validP(a.position,a.seed,a.tick,a.seq,a.v,a.scenario)||!Array.isArray(a.journal)||a.journal.length!==Math.min(a.seq,24))return fail();
 let b=a.anchor;if(!sameKeys(b,'seq rev cuts tick funding realized cash debt position'+(a.scenario&&b?.seq>=a.scenario.seq?' scenario':'')+(v5?' pending orderStart auto':''))||v5&&(!int(b.auto,0,b.seq)||b.orderStart!==(b.seq>=a.orderStart?a.orderStart:0)||!pendingShape(b.pending,a.seed,b.tick,b.seq,a.scenario,b.position)||b.pending&&(!b.orderStart||b.pending.id<b.orderStart||b.pending.intent==='entry'&&b.debt)||!b.orderStart&&b.auto!==0)||b.seq!==a.seq-a.journal.length||!int(b.cuts,0,b.seq)||!int(b.rev,0,a.rev)||b.rev!==b.tick-START+b.seq-b.cuts-(v5?b.auto:0)||!int(b.tick,START,a.tick)||!int(b.funding,-LIMIT,LIMIT)||!int(b.realized,-LIMIT,LIMIT)||!int(b.cash)||!int(b.debt)||b.cash&&b.debt||b.cash-b.debt!==b.funding+b.realized||!validP(b.position,a.seed,b.tick,b.seq,a.v,a.scenario)||(b.seq===0&&(b.tick!==START||b.funding!==0||b.realized!==0||b.cash!==0||b.debt!==0||b.position!==null)))return fail();
 const sc=a.scenario;if(v5&&sc&&(sc.priorVersion===5?a.orderStart>=sc.seq:a.orderStart<=sc.seq))return fail();if(!sameScenario(b.scenario,sc&&b.seq>=sc.seq?sc:undefined))return fail();if(sc&&(b.seq<sc.seq&&b.tick>sc.armedAt||b.seq>=sc.seq&&b.tick<sc.armedAt||b.seq>=sc.seq&&b.position&&b.position.order<sc.seq||b.seq===sc.seq&&(b.position||b.debt)))return fail();
 if(b.position&&b.cash-b.debt+pnl(a.seed,b.tick,b.position,sc)<b.position.margin)return fail();for(const j of a.journal)b=replayEntry(b,j,a.seed,a.tick,a.v,sc);if(!sameScenario(b.scenario,a.scenario)||b.seq!==a.seq||a.rev!==a.tick-START+a.seq-b.cuts-(v5?b.auto:0)||a.cash!==b.cash||a.debt!==b.debt||a.funding!==b.funding||a.realized!==b.realized||!equalP(a.position,b.position)||v5&&(b.orderStart!==a.orderStart||!samePending(a.pending,b.pending)||!!firstPending(b,a.seed,a.tick,sc))||(a.position&&metrics(a).equity<a.position.margin))return fail();return a}
function token(a){return a.run+':'+a.rev}
function apply(save,expected,cmd){const old=validate(save);if(expected!==token(old))throw Error('別の操作が先に確定しました');const a={...old,rev:old.rev+1,journal:old.journal.slice()},s={...save,junTradeV1:a};
 function append(kind,amount,pair='',order=null,detail=undefined){a.seq++;if(a.journal.length===24){a.anchor=replayEntry(a.anchor,a.journal[0],a.seed,a.tick,a.v,a.scenario);a.journal=a.journal.slice(1)}a.journal.push({id:a.seq,rev:a.rev,order,tick:a.tick,kind,amount,wallet:s.walletYen,bank:s.lifeSavings??0,cash:a.cash,debt:a.debt,pair,opened:detail!==undefined?detail:kind==='open'?{...a.position}:kind==='scenario'?{...a.scenario}:null})}
 function balance(value){a.cash=Math.max(0,value);a.debt=Math.max(0,-value)}
 function settle(kind,reservation=null){if(!a.position)throw Error('建玉がありません');const n=pnl(a.seed,a.tick,a.position,a.scenario),pair=a.position.pair,order=reservation?.id??a.position.order,detail=reservation?fillInfo(reservation,a.seed,a.tick,a.scenario):undefined;balance(a.cash-a.debt+n);a.realized+=n;a.position=null;if(a.v===5)a.pending=null;append(kind,n,pair,order,detail)}
 if((sameKeys(cmd,'type amount')||sameKeys(cmd,'type amount order')&&['withdraw','bank-out'].includes(cmd.type))&&['deposit','withdraw','bank-in','bank-out'].includes(cmd.type)){const x=cmd.amount,bank=cmd.type.startsWith('bank-'),field=bank?'lifeSavings':'walletYen',inside=cmd.type==='deposit'||cmd.type==='bank-in';if(!int(x,1,LIMIT))throw Error('金額は正の整数円です');const prev=s[field]??0;if(inside){if(prev<x)throw Error('振替元の残高が不足');s[field]=prev-x;a.funding+=x;balance(a.cash-a.debt+x)}else{if(a.position?cmd.order!==a.position.order:Object.hasOwn(cmd,'order'))throw Error('建玉が変わりました。出金条件を再確認してください');if(x>withdrawal(a).available)throw Error('出金可能額を超えています');s[field]=prev+x;a.funding-=x;a.cash-=x}if(!bank)s.cashLedger=[...(s.cashLedger??[]),{day:s.day,delta:s.walletYen-prev,balance:s.walletYen}].slice(-24);append(cmd.type,x,!inside&&a.position?a.position.pair:'',!inside&&a.position?a.position.order:null)}
 else if(cmd?.type==='scenario'){requireArm(a,cmd);a.scenario={id:SNB_ID,armedAt:a.tick,seq:a.seq+1,priorVersion:a.v};if(a.v!==5)a.v=4;append('scenario',0)}
 else if(sameKeys(cmd,'type pair side size lev')&&cmd.type==='open'){if(waiting(a))throw Error('次の市場tickから注文できます');if(a.pending)throw Error('先に予約注文を取り消してください');if(a.position||a.debt)throw Error('先に建玉を決済するか不足金を返済してください');const p=estimate(a.seed,a.tick,cmd.pair,cmd.side,cmd.size,cmd.lev,a.scenario);if(a.cash+pnl(a.seed,a.tick,p,a.scenario)<p.margin)throw Error('スプレッド込みの証拠金が不足しています');if(a.v===2&&expanded(p.pair))a.v=3;a.position={...p,order:a.seq+1};append('open',0,p.pair,a.position.order)}
 else if(cmd?.type==='reserve'||cmd?.type==='replace-reserve'){
  const d=pendingDraft(a,cmd),replaced=a.pending?.id;if(a.v!==5){a.v=5;a.orderStart=d.id;a.anchor={...a.anchor,pending:null,orderStart:0,auto:0}}
  a.pending=d;append(cmd.type,0,d.pair,replaced??d.id,{...d})
 }
 else if(cmd?.type==='cancel-reserve'){if(!sameKeys(cmd,'type reserveId')||!a.pending||cmd.reserveId!==a.pending.id)throw Error('予約が変更されました。再確認してください');const d=a.pending;a.pending=null;append('cancel-reserve',0,d.pair,d.id)}
 else if(sameKeys(cmd,'type')&&cmd.type==='close')settle('close');
 else if(sameKeys(cmd,'type')&&['seizure','debt-relief'].includes(cmd.type)){if(a.position)throw Error('先に建玉を決済する必要があります');const adjustment=-a.cash+(cmd.type==='debt-relief'?a.debt:0);a.funding+=adjustment;balance(a.cash-a.debt+adjustment);if(a.v===5)a.pending=null;append(cmd.type,adjustment)}
 else if(sameKeys(cmd,'type')&&cmd.type==='tick'){if(a.tick>=MAXT)throw Error('市場時計の上限です');a.tick++;
  const d=a.pending,k=d?pendingAction(a,a.seed,a.tick,a.scenario):null;
  if(a.position&&metrics(a).equity<a.position.margin)settle('cut');
  else if(k==='reserve-close')settle(k,d);
  else if(k==='reserve-open'){a.position={...estimate(a.seed,a.tick,d.pair,d.side,d.size,d.lev,a.scenario),order:a.seq+1};a.pending=null;append(k,0,d.pair,d.id,fillInfo(d,a.seed,a.tick,a.scenario,a.position))}
  else if(k){a.pending=null;append(k,0,d.pair,d.id,{...d})}
 }
 else throw Error('不明な操作');validate(s);return s}
/* Internal game events only. applyReviewed does not accept these actions. */
function applyLife(save,kind){if(!['confiscate','bankruptcy'].includes(kind))throw Error('未確認の生活イベント');let s=save,a=validate(s);const hadPosition=!!a.position,realizedBefore=a.realized;if(hadPosition)s=apply(s,token(a),{type:'close'});a=validate(s);const receipt={kind,tick:a.tick,closed:hadPosition,settledPnl:a.realized-realizedBefore,seized:a.cash,relieved:kind==='bankruptcy'?a.debt:0};s=apply(s,token(a),{type:kind==='bankruptcy'?'debt-relief':'seizure'});receipt.remainingDebt=s.junTradeV1.debt;return {save:s,receipt}}
function review(save,c){const a=validate(save),common={run:a.run,seq:a.seq,kind:c.type,cash:a.cash,debt:a.debt};if(c.type==='scenario'){requireArm(a,c);return {...common,id:SNB_ID}}
 if(c.type==='reserve'||c.type==='replace-reserve'){const d=pendingDraft(a,c),q=execPrice(a.seed,a.tick,d,a.scenario),required=d.intent==='entry'?estimate(a.seed,a.tick,d.pair,d.side,d.size,d.lev,a.scenario).margin:a.position.margin;return {...common,tick:a.tick,reserveId:a.pending?.id??null,intent:d.intent,orderKind:d.kind,pair:d.pair,side:d.side,size:d.size,lev:d.lev,position:d.position,target:d.target,expires:d.expires,quote:q,required}}
 if(c.type==='cancel-reserve'){if(!sameKeys(c,'type reserveId')||!a.pending||c.reserveId!==a.pending.id)throw Error('予約が変更されました。再確認してください');return {...common,reserveId:a.pending.id,pair:a.pending.pair,target:a.pending.target}}
 if(c.type==='open'){if(a.pending)throw Error('先に予約注文を取り消してください');if(waiting(a))throw Error('次の市場tickから注文できます');const p=estimate(a.seed,a.tick,c.pair,c.side,c.size,c.lev,a.scenario);return {...common,tick:a.tick,pair:c.pair,side:c.side,size:c.size,lev:c.lev,entry:p.entry,required:p.margin,entryMark:pnl(a.seed,a.tick,p,a.scenario),order:a.position?.order??null}}
 if(c.type==='close'){const p=a.position;if(!p)throw Error('建玉がありません');const q=quote(a.seed,a.tick,p.pair,a.scenario);return {...common,tick:a.tick,order:p.order,pair:p.pair,side:p.side,size:p.size,lev:p.lev,entry:p.entry,required:p.margin,exit:p.side===1?q.bid:q.ask,pnl:pnl(a.seed,a.tick,p,a.scenario)}}
 if((c.type==='withdraw'||c.type==='bank-out')&&(a.position||Object.hasOwn(c,'order'))){
  if(!a.position||c.order!==a.position.order)throw Error('建玉が変わりました。出金条件を再確認してください');
  const p=a.position,q=quote(a.seed,a.tick,p.pair,a.scenario),w=withdrawal(a);return {...common,amount:c.amount,walletYen:save.walletYen,lifeSavings:save.lifeSavings??0,order:p.order,pair:p.pair,tick:a.tick,bid:q.bid,ask:q.ask,required:p.margin,reserve:w.reserve,available:w.available}
 }
 if(['deposit','withdraw','bank-in','bank-out'].includes(c.type))return {...common,amount:c.amount,walletYen:save.walletYen,lifeSavings:save.lifeSavings??0,order:a.position?.order??null};throw Error('確認対象外の操作')}
function sameReview(a,b){if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const left=Object.keys(a),right=Object.keys(b);return left.length===right.length&&left.every(k=>Object.hasOwn(b,k)&&a[k]===b[k])}
function applyReviewed(save,expected,c,ticket){if(c.type!=='tick'&&!sameReview(review(save,c),ticket))throw Error('表示した見積または建玉が変わりました。再確認してください');return apply(save,expected,c)}
return Object.freeze({PAIRS,LEGACY_PAIRS,CURRENCIES,marketBases,SNB_ID,SNB_WAIT,SNB_RECOVERY,SNB_WIDE,SNB_MAX_LEV,SNB_MAX_SIZE,scenarioInfo,orderLimits,canArm,waiting,TTL,targetPrice,execPrice,triggered,LEVERAGE,SIZES,START,MAXT,STEP,EPOCH,review,sameReview,applyReviewed,applyLife,create,validate,apply,metrics,withdrawal,estimate,quote,mid,bases,candles,news,digits,token,pnl})
}
// Injected inside the version-pinned factory. Internal R2 books are never written independently.
const legacy=makeCore(null),{START,MAXT,SNB_WAIT,SNB_RECOVERY}=legacy,books=new Map();
const has=(a,k)=>Object.prototype.hasOwnProperty.call(a,k),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),
 keys=(a,list)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).sort().join(' ')===list.split(' ').sort().join(' '),
 nat=(a,l,h)=>Number.isSafeInteger(a)&&a>=l&&a<=h,formats=[2,3,4,5],
 fail=()=>{throw Error('市場の開始記録と保存が一致しません。上書きしません')};
function eligible(a){return !!a&&formats.includes(a.v)&&(!a.scenario||a.tick>=a.scenario.armedAt+SNB_WAIT+SNB_RECOVERY)}
function marker(a){return {alg:2,since:a.tick,seq:a.seq,rev:a.rev,nativeAt:a.v,seed:a.seed,run:a.run}}
function getContext(a){
 if(!a||a.v!==6)return null;
 const m=a.marketEpoch;if(!keys(m,'alg since seq rev nativeAt seed run')||m.alg!==2||!nat(m.since,START,a.tick-1)||
  !nat(m.seq,0,a.seq)||!nat(m.rev,0,a.rev-1)||m.seed!==a.seed||m.run!==a.run||!formats.includes(m.nativeAt)||
  !formats.includes(a.nativeMarketVersion)||a.nativeMarketVersion<m.nativeAt||!eq(a.anchor?.marketWitness,m)||
  m.rev<m.since-START||m.rev>m.since-START+m.seq||a.tick>MAXT||
  (a.scenario&&(a.scenario.seq>m.seq||a.scenario.armedAt+SNB_WAIT+SNB_RECOVERY>m.since))||
  (m.nativeAt===4&&!a.scenario)||(m.nativeAt<4&&a.scenario)||
  (m.nativeAt===5&&a.orderStart>m.seq)||(m.nativeAt!==5&&a.orderStart<=m.seq))return fail();
 // Audit both sides of the epoch against actual entries, including compacted anchors.
 for(const j of a.journal||[]){if(j.id<=m.seq?(j.tick>m.since||j.rev>m.rev):(j.tick<=m.since||j.rev<=m.rev))return fail()}
 if(a.anchor.seq<=m.seq?(a.anchor.tick>m.since||a.anchor.rev>m.rev):(a.anchor.tick<=m.since||a.anchor.rev<=m.rev))return fail();
 return m
}
function book(m){if(!m)return legacy;const k=m.seed+':'+m.since;let e=books.get(k);if(!e){const tape=tapeAPI.createTape(m.seed,m.since),core=makeCore(tape);e={...core,_tape:tape};
 if(books.size>=6)books.delete(books.keys().next().value);books.set(k,e)}return e}
function clean(s){const a=s.junTradeV1;if(a?.v!==6)return s;
 const {marketEpoch,nativeMarketVersion,...bare}=a,{marketWitness,...anchor}=a.anchor;return {...s,junTradeV1:{...bare,v:nativeMarketVersion,anchor}}}
function wrap(s,m){if(!m)return s;const a=s.junTradeV1;return {...s,junTradeV1:{...a,v:6,nativeMarketVersion:a.v,marketEpoch:{...m},anchor:{...a.anchor,marketWitness:{...m}}}}}
function validate(s){const a=s?.junTradeV1,m=getContext(a);book(m).validate(clean(s));return a}
function process(s,token,c,ticket,reviewed){
 const a=validate(s);if(c?.type==='scenario')throw Error('相場イベントは通常の取引中に発生します');
 const m=getContext(a)||(c?.type==='tick'&&eligible(a)?marker(a):null),e=book(m),input=clean(s);
 const next=reviewed?e.applyReviewed(input,token,c,ticket):e.apply(input,token,c);
 const out=wrap(next,m);validate(out);return out
}
function review(s,c){const a=validate(s);if(c?.type==='scenario')throw Error('相場イベントは通常の取引中に発生します');return book(getContext(a)).review(clean(s),c)}
function apply(s,k,c){return process(s,k,c,null,false)}
function applyReviewed(s,k,c,t){return process(s,k,c,t,true)}
function applyLife(s,k){const a=validate(s),m=getContext(a),r=book(m).applyLife(clean(s),k);const out=wrap(r.save,m);validate(out);return {...r,save:out}}
const acct=a=>a?.v===6?clean({junTradeV1:a}).junTradeV1:a;
function metrics(a){return book(getContext(a)).metrics(acct(a))}
function withdrawal(a){return book(getContext(a)).withdrawal(acct(a))}
function forAccount(a){
 const m=getContext(a),e=book(m),bound=m?e._tape:null;
 const at=(t)=>{if(!nat(t,0,a.tick))throw Error('未到来の相場は参照できません')};
 const validSeed=s=>{if(s!==a.seed)throw Error('別の市場です')};
 const scoped=(fn,idx)=>function(...args){validSeed(args[0]);at(args[idx]);return fn(...args)};
 function frame(t){at(t);if(!m)return null;const f=bound.frameAt(t);return Object.freeze({tick:f.tick,bulletin:f.bulletin,indices:f.indices})}
 function news(seed,t){validSeed(seed);at(t);const base=e.news(seed,t),f=frame(t),b=f?.bulletin;
  if(!b)return {...base,bulletin:null,indices:f?.indices||[]};
  const current=b.tick>=base.published.tick?{...base.published,tick:b.tick,name:b.phase,title:b.title,area:'市場速報'}:base.published;
  return {...base,published:current,bulletin:b,indices:f.indices}}
 return Object.freeze({...api,quote:scoped(e.quote,1),mid:e.mid,bases:(s,t)=>{validSeed(s);at(t);return e.marketBases(s,t,a.scenario).slice(0,3)},marketBases:scoped(e.marketBases,1),candles:scoped(e.candles,2),estimate:scoped(e.estimate,1),pnl:scoped(e.pnl,1),execPrice:scoped(e.execPrice,1),news,marketFrame:frame})
}
const api=Object.freeze({...legacy,canArm:()=>false,canMigrate:eligible,forAccount,validate,review,apply,applyReviewed,applyLife,metrics,withdrawal,tapeCatalogueCount:tapeAPI.count});
return api;

});
