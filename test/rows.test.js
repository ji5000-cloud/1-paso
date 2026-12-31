import test from 'node:test';
import assert from 'node:assert/strict';
import {parseSheets,parseRest} from '../js/rows.js';
const H=['Día','Ejercicio','Series','Reps','Peso (kg)','Descanso (seg)'];
const p=(rows,name='Hoja1')=>parseSheets([{name,rows}]);
test('lee filas, hereda el día y reconoce el día de la semana',()=>{
  const r=p([['Mi rutina'],H,['Lunes: Pecho','Press banca',4,10,'12,5',90],['','Fondos','3','8-12','','1:30'],[],['Miércoles','Sentadilla',5,5,100,'2 min']]);
  assert.deepEqual(r.errors,[]);
  assert.deepEqual(r.days.map(d=>[d.name,d.weekday,d.exercises.length]),[['Lunes: Pecho',1,2],['Miércoles',3,1]]);
  const [a,b]=r.days[0].exercises;
  assert.deepEqual([a.sets,a.reps,a.weight,a.rest],[4,10,12.5,90]);
  assert.deepEqual([b.reps,b.target,b.weight,b.rest],[8,'8-12',0,90]);
  assert.equal(r.days[1].exercises[0].rest,120);
});
test('descansos en varios formatos',()=>{
  for(const [v,s] of [[90,90],['90 s',90],['1:30',90],['2 min',120],['1,5 min',90],['1 min 30',90],['1\'30"',90],[90/86400,90],[90/1440,90],[120/1440,120],['',60],[0,0]]) assert.equal(parseRest(v),s,String(v));
  assert.ok(Number.isNaN(parseRest('mucho')));
});
test('reps convertidas en fecha dan error en su fila',()=>{
  const r=p([H,['A','Curl',3,45880,10,60],['A','Remo',3,10,10,60]]);
  assert.equal(r.errors.length,1); assert.equal(r.errors[0].row,2); assert.match(r.errors[0].message,/fecha/);
  assert.equal(r.days[0].exercises.length,1);
});
test('sin columna Día usa el nombre de cada hoja; encabezados en inglés',()=>{
  const r=parseSheets([{name:'Push',rows:[['Exercise','Sets','Reps'],['Bench',3,10]]},{name:'Notas',rows:[['hola']]},{name:'Pull',rows:[['Exercise','Sets','Reps'],['Row',3,10]]}]);
  assert.deepEqual(r.days.map(d=>d.name),['Push','Pull']); assert.equal(r.days[0].exercises[0].rest,90);
});
test('errores claros: sin encabezados, series vacías, ejercicio vacío',()=>{
  assert.match(p([['x','y']]).errors[0].message,/Ejercicio/);
  const r=p([H,['A','Curl','',10,0,60],['A','',3,10,0,60]]); assert.equal(r.errors.length,2);
});
test('mismo día repetido se une aunque cambien mayúsculas',()=>{
  const r=p([H,['Pecho','A',3,10,0,60],['Pierna','B',3,10,0,60],['PECHO','C',3,10,0,60]]); assert.equal(r.days.length,2); assert.equal(r.days[0].exercises.length,2);
});
test('descanso en minutos cuando el encabezado lo dice',()=>{
  const h=[...H.slice(0,5),'Descanso (min)'], r=p([h,...[2,1.5,.5,'2','1:30','90 seg',90/86400,90/1440].map(v=>['A','x',3,10,0,v])]);
  assert.deepEqual(r.days[0].exercises.map(e=>e.rest),[120,90,30,120,90,90,90,90]);
});
test('"Descanso (min:seg)" sigue leyendo un número como segundos',()=>{
  assert.equal(p([[...H.slice(0,5),'Descanso (min:seg)'],['A','x',3,10,0,90]]).days[0].exercises[0].rest,90);
});
test('encabezados con "Nombre del", "N° de" y "Tiempo de"; Día manda sobre Rutina',()=>{
  const r=p([['Rutina','Día','Nombre del ejercicio','N° de series','Nº repeticiones','Peso','Tiempo de descanso'],['Fuerza','Lunes','A',3,10,0,45],['Fuerza','Martes','B',4,8,0,120]]);
  assert.deepEqual(r.errors,[]); assert.deepEqual(r.days.map(d=>[d.name,d.exercises[0].sets,d.exercises[0].rest]),[['Lunes',3,45],['Martes',4,120]]);
});
test('una fecha en la columna Día se lee como fecha, no como número',()=>{
  const [d]=p([H,[46027,'A',3,10,0,60]]).days; assert.match(d.name,/^lunes.*5 de enero/i); assert.equal(d.weekday,1);
});
test('una columna en libras se convierte a kg',()=>{
  const r=p([['Día','Ejercicio','Series','Reps','Peso (lb)'],['A','Banca',3,10,100],['A','Remo',3,10,'']]);
  assert.deepEqual(r.days[0].exercises.map(e=>e.weight),[45.4,0]);
});
test('repeticiones por tiempo',()=>{
  const r=p([H,['A','Plancha',3,'30 seg',0,60],['A','Plancha lateral',3,45,0,60],['A','Plancha',3,'1 min',0,60],['A','Hollow hold',3,'20-30 s',0,60],['A','Curl',3,12,5,60],['A','Isométrico',2,'0:45',0,60],['A','Plancha',3,40/86400,0,60]]);
  assert.deepEqual(r.errors,[]);
  assert.deepEqual(r.days[0].exercises.map(e=>[e.reps,e.target,e.unit]),[[30,'30','secs'],[45,'45','secs'],[60,'60','secs'],[20,'20-30','secs'],[12,'12','reps'],[45,'45','secs'],[40,'40','secs']]);
  assert.equal(p([H,['A','Plancha',3,'mucho',0,60]]).errors.length,1);
});
test('ejercicios largos por tiempo, hasta dos horas',()=>{
  const r=p([H,['A','Bicicleta',1,'30 min','',0],['A','Plancha',3,'30-45 s','',60],['A','Bicicleta',1,'3:00:00','',0]]);
  assert.deepEqual(r.days[0].exercises.map(e=>[e.reps,e.target,e.unit]),[[1800,'1800','secs'],[30,'30-45','secs']]); assert.equal(r.errors.length,1);
});
