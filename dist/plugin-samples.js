'use strict';
const pluginSamples=[
 {
  format:'VoxelSeamPlugin',api:1,id:'aurora',version:'1.0.0',author:'VoxelSeam',
  name:['Северное сияние','Aurora'],
  brush:{name:['Чешуя','Scales'],tile:[[60,90,60,-90,-50,-90],[-50,0,-50,60,90,60],[-90,-50,-90,-50,0,-50]]},
  effect:{name:['Полярный свет','Polar glow'],steps:[{op:'gradient',value:['#121332','#383777','#167999','#58efc0','#f4fdd7']}]},
  palette:['#241f51','#5446ad','#168297','#26bbaa','#70f4c3','#f4fdd7']
 },
 {
  format:'VoxelSeamPlugin',api:1,id:'sandstone',version:'1.0.0',author:'VoxelSeam',
  name:['Песчаник','Sandstone'],
  brush:{name:['Кирпич','Brick'],tile:[[100,80,40,-80],[0,-20,0,-80],[-70,-70,-70,-80],[40,-80,100,80],[0,-80,0,-20],[-70,-80,-70,-70]]},
  effect:{name:['Тёплый закат','Sunset'],steps:[{op:'gradient',value:['#311431','#ac3c57','#f47a46','#ffe196']},{op:'contrast',value:12}]},
  palette:['#50203c','#98335b','#d45447','#f89a50','#ffca75','#ffe9b7']
 }
];
