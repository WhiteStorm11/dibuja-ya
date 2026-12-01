const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const registerGames = require('./games');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  connectionStateRecovery: { maxDisconnectionDuration: 60000 }
});

app.use(express.static(path.join(__dirname, 'public')));

// --- Room management ---
const rooms = new Map();
const disconnectTimers = new Map();
const memes = new Map([
  ['drake', { name: 'Drake', url: 'https://i.imgflip.com/30b1gx.jpg' }],
  ['perro', { name: 'This Is Fine', url: 'https://i.imgflip.com/wxica.jpg' }],
  ['botones', { name: 'Dos botones', url: 'https://i.imgflip.com/1g8my4.jpg' }],
  ['pikachu', { name: 'Pikachu sorprendido', url: 'https://i.imgflip.com/2kbn1e.jpg' }],
  ['gato', { name: 'Mujer y gato', url: 'https://i.imgflip.com/345v97.jpg' }],
  ['distraido', { name: 'Novio distraído', url: 'https://i.imgflip.com/1ur9b0.jpg' }]
]);
app.get('/api/memes', (_, res) => {
  res.json(Array.from(memes, ([id, meme]) => ({ id, ...meme })));
});

const clues = new Map([
  ['perro', 'Muevo la cola cuando me alegro y ladro aunque no sepa hablar.'],
  ['gato', 'Tengo bigotes y ronroneo sin llevar motor.'],
  ['casa', 'Tengo puertas y ventanas y te espero cuando vuelves.'],
  ['luna', 'A veces parezco una uña y otras un plato redondo.'],
  ['sol', 'Salgo cada mañana y puedo quemarte sin tocarte.'],
  ['árbol', 'Bebo con los pies y cambio de abrigo con las estaciones.'],
  ['avión', 'Tengo alas, pero nunca las bato.'],
  ['barco', 'Me muevo sin ruedas por un camino de agua.'],
  ['río', 'Tengo corriente y nunca necesito enchufe.'],
  ['guitarra', 'Tengo cuerdas, pero no sirvo para amarrar nada.'],
  ['pelota', 'Me golpean y salgo saltando sin quejarme.'],
  ['reloj', 'Tengo agujas y nunca coso.'],
  ['pizza', 'Soy redonda, llego en una caja cuadrada y me comen en triángulos.'],
  ['helado', 'Entre más calor hace, más rápido desaparezco.'],
  ['dragón', 'En los cuentos vuelo y hago fogatas sin fósforos.'],
  ['fantasma', 'Aparece en historias de casas embrujadas.'],
  ['elefante', 'Puedo beber agua con una nariz muy larga.'],
  ['jirafa', 'Alcanzo las hojas altas sin trepar al árbol.'],
  ['pulpo', 'Con mis brazos podría abrazar a ocho personas a la vez.'],
  ['pingüino', 'Un ave que nada y viste de blanco y negro.'],
  ['bicicleta', 'Tengo dos ruedas y avanzo cuando tú haces el esfuerzo.'],
  ['paraguas', 'Abro mis costillas cuando empieza a llover.'],
  ['libro', 'Puedo contarte historias sin decir una sola palabra en voz alta.'],
  ['volcán', 'Soy una montaña que a veces escupe roca derretida.'],
  ['arcoíris', 'Aparece cuando se encuentran la lluvia y el sol.'],
  ['piano', 'Tengo teclas y con ellas hago música.'],
  ['cámara', 'Atrapo un instante sin ponerle una jaula.'],
  ['dado', 'Tengo caras y puntitos, pero ningún ojo.'],
  ['burbuja', 'Me escapo flotando del jabón y mi nombre tiene dos B.'],
  ['tortuga', 'Cargo mi refugio a cuestas y jamás llevo prisa.'],
  ['abeja', 'Visito flores y fabrico algo dulce en casa.'],
  ['araña', 'Tejo sin agujas y mi tela atrapa visitas.'],
  ['globo', 'Me llenas de aire y puedo escaparme por el cielo.'],
  ['tijeras', 'Tengo dos hojas y nunca he sido un libro.'],
  ['martillo', 'Le doy en la cabeza a los clavos para ayudarlos a entrar.'],
  ['ancla', 'Me lanzan al agua para que el barco se quede quieto.'],
  ['vela', 'Alumbro mientras me hago cada vez más pequeña.'],
  ['campana', 'Tengo lengua y hablo cuando me balancean.'],
  ['robot', 'Puedo seguir tus órdenes sin respirar ni pestañear.'],
  ['cactus', 'Guardo agua aunque vivo donde casi nunca llueve.'],
  ['tren', 'Llevo muchos vagones y sigo un camino hecho de rieles.'],
  ['castillo', 'Tengo torres y solían defenderme desde mis muros.'],
  ['sofá', 'Tengo brazos y respaldo, y me buscan para descansar.'],
  ['sandía', 'Visto de verde por fuera y escondo pepitas en mi barriga roja.'],
  ['espejo', 'Me miras y siempre te devuelvo la mirada.'],
  ['huevo', 'Tengo cáscara y puedo acabar en una tortilla o en un nido.'],
  ['llave', 'Soy pequeña, tengo dientes y puedo abrirte la puerta.'],

  // Animales
  ['león', 'Llevo una melena y rujo muy fuerte.'],
  ['tigre', 'Mis rayas oscuras parecen pintadas sobre mi pelaje naranja.'],
  ['cebra', 'Parezco un caballo vestido de rayas blancas y negras.'],
  ['rinoceronte', 'Tengo un cuerno sobre la nariz.'],
  ['hipopótamo', 'Tengo una boca enorme y paso mucho tiempo en el agua.'],
  ['mono', 'Salto de rama en rama y puedo sujetarme con la cola.'],
  ['oso', 'Soy grande y peludo, y a veces busco miel.'],
  ['panda', 'Tengo manchas negras alrededor de los ojos y como bambú.'],
  ['koala', 'Me abrazo a los árboles y como hojas de eucalipto.'],
  ['canguro', 'Salto con mis patas grandes y llevo a mi cría en una bolsa.'],
  ['conejo', 'Tengo orejas largas y una cola redonda.'],
  ['ardilla', 'Guardo nueces y llevo una cola esponjosa.'],
  ['ratón', 'Soy pequeño, tengo bigotes y puedo caber por un agujero.'],
  ['zorro', 'Tengo orejas puntiagudas y una cola naranja muy tupida.'],
  ['lobo', 'Vivo en manada y aúllo.'],
  ['ciervo', 'A veces llevo dos astas que parecen ramas.'],
  ['caballo', 'Tengo crin, galopo y puedo llevarte sobre mi lomo.'],
  ['burro', 'Soy pariente del caballo, con orejas muy largas y un rebuzno.'],
  ['vaca', 'Mugiendo en el campo, doy leche.'],
  ['cerdo', 'Tengo hocico redondo y me gusta el barro.'],
  ['oveja', 'Llevo un abrigo de lana que crece conmigo.'],
  ['cabra', 'Trepar una roca es fácil para mí, y a veces llevo barba.'],
  ['gallina', 'Cacareo en el gallinero y pongo huevos.'],
  ['pollito', 'Acabo de salir del huevo y hago pío.'],
  ['pato', 'Tengo patas palmeadas y digo cuac.'],
  ['ganso', 'Tengo cuello largo y camino en fila hacia el estanque.'],
  ['loro', 'Tengo plumas coloridas y puedo repetir lo que dices.'],
  ['búho', 'Veo muy bien de noche con mis ojos redondos.'],
  ['águila', 'Desde muy arriba puedo ver algo moverse en el suelo.'],
  ['flamenco', 'Soy rosa y puedo descansar de pie sobre una sola pata.'],
  ['pavo real', 'Abro mi cola como un abanico de ojos de colores.'],
  ['paloma', 'Me ves mucho en las plazas y antes llevaba mensajes.'],
  ['murciélago', 'Duermo colgado boca abajo y salgo volando de noche.'],
  ['rana', 'Croo, salto y puedo vivir cerca del agua.'],
  ['lagartija', 'Soy pequeña, corro por las paredes y puedo perder mi cola.'],
  ['serpiente', 'Me arrastro sin tener una sola pata.'],
  ['cocodrilo', 'Me escondo en el agua con los ojos fuera y muchos dientes.'],
  ['ballena', 'Soy enorme y puedo lanzar agua por encima de mi cabeza.'],
  ['delfín', 'Salto sobre el agua y uso sonidos para orientarme.'],
  ['tiburón', 'A veces solo ves mi aleta antes de que aparezcan mis dientes.'],
  ['pez', 'Nado con aletas y respiro bajo el agua.'],
  ['caballito de mar', 'Tengo cabeza de caballo y una cola enrollada para sujetarme.'],
  ['estrella de mar', 'Tengo forma de estrella, pero vivo en el fondo del mar.'],
  ['medusa', 'Floto como un paraguas transparente y mis tentáculos pueden picar.'],
  ['cangrejo', 'Tengo pinzas y a menudo camino de lado.'],
  ['caracol', 'Llevo una concha en espiral y dejo un caminito brillante.'],
  ['mariposa', 'Antes fui oruga y ahora tengo alas de colores.'],
  ['oruga', 'Camino sobre muchas patas antes de convertirme en mariposa.'],
  ['mariquita', 'Tengo caparazón rojo y puntitos negros.'],
  ['hormiga', 'Camino en fila y cargo cosas más grandes que yo.'],
  ['libélula', 'Tengo cuatro alas largas y vuelo cerca del agua.'],
  ['mosquito', 'Me oyes zumbar cerca de la oreja antes de que te pique.'],
  ['lombriz', 'Vivo bajo tierra y me muevo sin patas.'],
  ['erizo', 'Si me asusto, me hago bolita y saco las púas.'],
  ['mapache', 'Mi cara parece llevar una máscara y mi cola tiene anillos.'],
  ['llama', 'Tengo cuello largo, vivo en los Andes y a veces escupo.'],
  ['camello', 'Cruzo el desierto con una o dos jorobas.'],
  ['foca', 'Nado con aletas y puedo descansar sobre el hielo.'],
  ['morsa', 'Salgo del agua con dos colmillos largos.'],
  ['castor', 'Uso mis dientes para talar madera y construir presas.'],

  // Naturaleza
  ['gota de agua', 'Caigo de una nube o de una llave y a veces parezco una lágrima.'],
  ['montaña', 'Soy más alta que una colina y puedo tener nieve en la cima.'],
  ['nube', 'Floto en el cielo, cambio de forma y a veces traigo lluvia.'],
  ['lluvia', 'Caigo del cielo y hago charcos.'],
  ['rayo', 'Cruzo el cielo como una línea brillante y el trueno me sigue.'],
  ['nieve', 'Caigo blanca y fría, y sirvo para hacer muñecos.'],
  ['estrella', 'Brillo de noche y, en los dibujos, suelo tener cinco puntas.'],
  ['planeta', 'Doy vueltas alrededor de una estrella.'],
  ['isla', 'Soy un pedazo de tierra con agua por todos lados.'],
  ['playa', 'Tengo arena y olas, y la gente a veces llega en chanclas.'],
  ['palmera', 'Tengo un tronco largo y hojas que parecen un abanico.'],
  ['cascada', 'Soy agua que se arroja desde lo alto de una roca.'],
  ['lago', 'Soy una gran porción de agua rodeada de tierra.'],
  ['cueva', 'Soy una entrada oscura en la roca.'],
  ['piedra', 'Soy dura, puedo estar en el suelo y sirvo para hacer sapitos en un lago.'],
  ['hoja', 'Crezco en una rama y puedo caer cuando cambia la estación.'],
  ['trébol', 'Normalmente tengo tres hojas. Una más y dicen que doy suerte.'],
  ['girasol', 'Soy una flor amarilla con un centro grande lleno de semillas.'],
  ['hongo', 'Tengo pie y sombrero, aunque jamás me visto.'],
  ['fogata', 'Hago calor en un campamento y puedo tostar malvaviscos.'],
  ['carámbano', 'Cuelgo de un techo cuando el agua se congela.'],

  // Objetos, juegos y herramientas
  ['candado', 'Tengo un arco de metal y guardo cerrado lo que tú elijas.'],
  ['peón de ajedrez', 'Empiezo en la primera fila de piezas pequeñas y avanzo casilla por casilla.'],
  ['corona', 'Voy sobre la cabeza de un rey o una reina.'],
  ['lápiz', 'Me sacan punta y me hago más corto cuando escribo.'],
  ['borrador', 'Hago desaparecer lo que escribiste con grafito.'],
  ['regla', 'Soy recta y estoy llena de marcas para medir.'],
  ['cuaderno', 'Tengo hojas para que apuntes lo que quieras.'],
  ['mochila', 'Cargo tus cosas mientras tú me cargas en la espalda.'],
  ['gafas', 'Tengo dos lentes y descanso sobre tu nariz.'],
  ['sombrero', 'Me llevas sobre la cabeza y a veces doy sombra.'],
  ['bufanda', 'Me enrollas en tu cuello cuando hace frío.'],
  ['guante', 'Tengo espacio para cinco dedos y solo una mano.'],
  ['media', 'Soy de tela y me escondo dentro de un zapato.'],
  ['camiseta', 'Soy ropa con mangas cortas y se me ve mucho en verano.'],
  ['pantalón', 'Una prenda con dos piernas y generalmente bolsillos.'],
  ['vestido', 'Una sola prenda que cubre el torso y cae como una falda.'],
  ['anillo', 'Rodeo un dedo y a veces llevo una piedra brillante.'],
  ['collar', 'Me cuelgas del cuello y puedo llevar un dije.'],
  ['reloj de arena', 'Mido el tiempo con granitos que pasan de arriba hacia abajo.'],
  ['linterna', 'Ilumino el camino cuando me enciendes con la mano.'],
  ['bombillo', 'Me enroscas y doy luz cuando hay corriente.'],
  ['semáforo', 'Mis tres colores dicen cuándo parar y cuándo seguir.'],
  ['farol', 'Doy luz, pero mi lámpara tiene una cubierta alrededor.'],
  ['taza', 'Tengo un asa y sirvo para tomar algo caliente.'],
  ['vaso', 'Me llenas de bebida y generalmente no tengo asa.'],
  ['botella', 'Tengo cuello estrecho y una tapa para que el líquido no se salga.'],
  ['cuchara', 'Mi punta redonda recoge sopa.'],
  ['tenedor', 'Tengo dientes, pero nunca mastico lo que pincho.'],
  ['cuchillo', 'Tengo filo para cortar lo que hay en el plato.'],
  ['plato', 'Pongo la comida delante de ti y soy casi siempre redondo.'],
  ['olla', 'Tengo tapa y voy al fuego cuando cocinas sopa.'],
  ['sartén', 'Soy baja, redonda y con mango, buena para freír un huevo.'],
  ['escoba', 'Tengo un palo largo y barro el piso.'],
  ['balde', 'Llevo agua de un lado a otro y tengo una agarradera.'],
  ['cepillo de dientes', 'Tengo cerdas y un mango para limpiar tu sonrisa.'],
  ['jabón', 'Me hago espuma cuando me frotas con agua.'],
  ['toalla', 'Absorbo el agua que te queda después del baño.'],
  ['peine', 'Tengo muchos dientes en fila y arreglo el pelo.'],
  ['almohada', 'Apoyas tu cabeza sobre mí para dormir.'],
  ['cama', 'Tengo colchón y sábanas, y vuelves a mí por la noche.'],
  ['silla', 'Tengo respaldo y te sostengo cuando te sientas.'],
  ['mesa', 'Tengo una superficie plana donde puedes comer o trabajar.'],
  ['ventana', 'Dejo entrar la luz y te dejo mirar afuera.'],
  ['puerta', 'Me abres para entrar y me puedes cerrar con llave.'],
  ['escalera', 'Mis peldaños te ayudan a subir o bajar.'],
  ['sierra', 'Mis dientes cortan madera en vez de comida.'],
  ['destornillador', 'Mi punta gira tornillos sin tener motor.'],
  ['tornillo', 'Tengo una rosca y me aprietan girándome.'],
  ['imán', 'Puedo atraer metal sin tocarlo.'],
  ['cinta métrica', 'Me desenrollas para medir y puedo volver a enrollarme.'],
  ['teléfono', 'Te deja llamar o mandar mensajes a quien está lejos.'],
  ['televisor', 'Tengo pantalla y en el sofá me miran para ver películas.'],
  ['computador', 'Tengo pantalla y puedes escribir instrucciones con un teclado.'],
  ['teclado', 'Tengo muchas teclas y sirve presionarme para escribir.'],
  ['audífonos', 'Van junto a tus orejas y dejan que solo tú escuches.'],
  ['micrófono', 'Hablo con tu voz al hacerla llegar más lejos.'],
  ['tambor', 'Hago ruido cuando golpeas una piel tensa.'],
  ['trompeta', 'Soy de metal y haces música soplando por una boquilla.'],
  ['cometa', 'Vuelo con el viento, pero me quedo atada a tu mano por un hilo.'],
  ['yo-yo', 'Bajo por mi cuerda y luego vuelvo a tu mano.'],
  ['patineta', 'Soy una tabla con cuatro ruedas y te paras sobre mí.'],
  ['balón de fútbol', 'Me patean hasta meterme en una portería.'],
  ['raqueta', 'Tengo una red tensa para golpear una pelota.'],
  ['trofeo', 'Me levanta quien gana un campeonato.'],
  ['medalla', 'Cuelgo del cuello de alguien que ganó o hizo algo destacado.'],
  ['regalo', 'Me envuelven y quizá me ponen un lazo antes de entregarme.'],
  ['caja fuerte', 'Tengo una puerta pesada para guardar objetos valiosos.'],
  ['cofre', 'Mi tapa se levanta y a los piratas les gusta encontrarme.'],

  // Comida, personajes y transporte
  ['manzana', 'Soy redonda, puedo ser roja o verde y tengo semillas en el centro.'],
  ['banano', 'Tengo una cáscara amarilla y curvada que pelas con la mano.'],
  ['pera', 'Soy verde o amarilla, ancha abajo y delgada arriba.'],
  ['fresa', 'Soy roja, tengo hojas arriba y semillitas por fuera.'],
  ['uva', 'Soy pequeña y redonda, y crecí junto a muchas como yo en un racimo.'],
  ['piña', 'Soy una fruta con corona de hojas y cáscara áspera.'],
  ['naranja', 'Tengo gajos y comparto mi nombre con un color.'],
  ['limón', 'Mi jugo es ácido y lo exprimes sobre la comida.'],
  ['cereza', 'Soy pequeña, roja y a veces dibujo un par unido por el tallo.'],
  ['coco', 'Tengo cáscara dura y agua dentro.'],
  ['aguacate', 'Soy verde por dentro y tengo una semilla grande en el centro.'],
  ['zanahoria', 'Soy naranja, crezco bajo tierra y me asoman hojas verdes.'],
  ['tomate', 'Soy rojo y redondo, y me hacen salsa para la pizza.'],
  ['cebolla', 'Tengo capas y puedes llorar cuando me cortas.'],
  ['maíz', 'Tengo filas de granitos amarillos que pueden convertirse en palomitas.'],
  ['brócoli', 'Parezco un arbolito verde que cabe en tu plato.'],
  ['pan', 'Me hornean y puedo sostener un sándwich.'],
  ['queso', 'Me derrito en la pizza y a veces me dibujan con huequitos.'],
  ['hamburguesa', 'Soy redonda y llevo carne entre dos panes.'],
  ['perro caliente', 'Una salchicha descansa en un pan alargado.'],
  ['taco', 'Llevo relleno dentro de una tortilla doblada.'],
  ['arepa', 'Soy redonda, de maíz y puedo llevar queso.'],
  ['empanada', 'Parezco una media luna rellena que fríen u hornean.'],
  ['galleta', 'Soy pequeña, crujiente y a veces tengo chispas de chocolate.'],
  ['dona', 'Soy dulce, redonda y puedo tener un hueco en el centro.'],
  ['pastel', 'En un cumpleaños quizá me ponen velas antes de cortarme.'],
  ['chocolate', 'Vengo del cacao y puedo venderme en una tableta de cuadritos.'],
  ['paleta', 'Me sostienes por un palito mientras me comes.'],
  ['sándwich', 'Tengo dos tajadas de pan y algo rico en medio.'],
  ['ladrón', 'Se lleva lo ajeno y en las caricaturas suele llevar antifaz.'],
  ['pirata', 'Busca tesoros y a menudo lo dibujan con parche en un ojo.'],
  ['bombero', 'Usa casco y manguera para apagar incendios.'],
  ['policía', 'Puede usar uniforme y patrullar las calles.'],
  ['chef', 'Lleva delantal y prepara los platos de un restaurante.'],
  ['astronauta', 'A veces usa un traje con casco para salir de la nave.'],
  ['payaso', 'Me dibujo una sonrisa enorme y puedo usar nariz roja.'],
  ['bruja', 'En los cuentos uso sombrero puntiagudo y vuelo en escoba.'],
  ['mago', 'Puedo sacar un conejo de un sombrero frente a ti.'],
  ['ninja', 'En los cuentos me cubro la cara y me muevo sin hacer ruido.'],
  ['sirena', 'Tengo cuerpo humano arriba y cola de pez abajo.'],
  ['esqueleto', 'Solo se ven mis huesos, de la cabeza a los pies.'],
  ['muñeco de nieve', 'Estoy hecho de bolas blancas y a veces uso una zanahoria de nariz.'],
  ['carro', 'Tengo cuatro ruedas y normalmente puedes manejarme por la calle.'],
  ['bus', 'Tengo muchas sillas y paro para recoger pasajeros.'],
  ['camión', 'Llevo carga por carretera y soy más grande que un carro.'],
  ['moto', 'Tengo motor, dos ruedas y necesitas casco para montarme.'],
  ['helicóptero', 'Vuelo porque unas aspas giran sobre mí.'],
  ['submarino', 'Navego sumergido y asomo un periscopio para mirar afuera.'],
  ['canoa', 'Soy una embarcación pequeña que puedes mover con remos.'],
  ['ambulancia', 'Enciendo la sirena cuando llevo a alguien al hospital.'],
  ['tractor', 'Tengo ruedas grandes y trabajo en el campo.'],
  ['carretilla', 'Me empujas con dos mangos y suelo tener una sola rueda.'],
  ['puente', 'Te ayudo a cruzar sobre el agua o una carretera.'],
  ['molino', 'El viento hace girar mis grandes aspas.']
]);

const guessAliases = new Map([
  ['gota de agua', ['gota']], ['peon de ajedrez', ['peon', 'pieza de ajedrez']],
  ['tijeras', ['tijera']], ['gafas', ['lentes', 'anteojos']],
  ['bombillo', ['bombilla', 'foco']], ['balde', ['cubo', 'cubeta']],
  ['computador', ['computadora', 'ordenador']], ['audifonos', ['auriculares']],
  ['balon de futbol', ['balon', 'pelota de futbol']], ['banano', ['banana', 'platano']],
  ['dona', ['rosquilla', 'donut']], ['pastel', ['torta', 'tarta']],
  ['carro', ['coche', 'auto', 'automovil']], ['bus', ['autobus', 'colectivo']],
  ['media', ['calcetin']], ['pantalon', ['pantalones']], ['paleta', ['polo', 'helado de palito']],
  ['caracol', ['caracol de tierra']], ['cangrejo', ['jaiba']]
]);

function normalizeGuess(value) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/\s+/g, ' ');
}

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (rooms.has(code));
  return code;
}

const expertClues = new Map([
  ['eclipse solar', 'Por unos minutos, alguien le roba al día su luz.'],
  ['máquina del tiempo', 'Podrías usarla para llegar ayer en vez de llegar tarde.'],
  ['lluvia de meteoros', 'Lo que cae del cielo parece revelar un montón de estrellas fugaces.'],
  ['castillo de naipes', 'Construcción de varios pisos que se derrumba con un soplido.'],
  ['caballo de Troya', 'Fue un regalo enorme con una sorpresa militar escondida.'],
  ['aurora boreal', 'Una cortina de colores baila al norte cuando cae la noche.'],
  ['biblioteca embrujada', 'Aquí hay libros que podrían moverse solos incluso cuando no hay nadie.'],
  ['isla flotante', 'Tiene tierra y árboles, pero para llegar te servirían más alas que un barco.'],
  ['monstruo del lago Ness', 'Muchos dicen que vive bajo el agua y casi nadie logra fotografiarlo.'],
  ['ciudad submarina', 'Sus habitantes vivirían entre edificios bajo las olas.'],
  ['efecto dominó', 'Una fichita cae y luego todo el mundo hace lo mismo.'],
  ['el laberinto del minotauro', 'El que se pierde entre estos pasillos se puede topar con un guardián con cuernos.'],
  ['montaña rusa abandonada', 'Sus vagones solían llenarse de gritos, hoy solo se oye el viento.'],
  ['tren fantasma', 'Tiene rieles y pasajeros que podrían atravesar las paredes.'],
  ['faro en una tormenta', 'Mientras el mar ruge, una luz en lo alto sigue señalando el camino.'],
  ['camaleón camuflado', 'Mira bien esa rama. Tal vez la rama te esté mirando.'],
  ['globo aerostático', 'Viajo sobre las casas gracias a una bolsa gigante llena de aire caliente.'],
  ['caja de Pandora', 'Parecía mejor idea dejar la tapa cerrada.'],
  ['biblioteca infinita', 'Nunca alcanzarías el último estante por más que caminaras.'],
  ['puente colgante', 'Cruzo abismos y las cuerdas me mantienen en el aire.'],
  ['marioneta sin hilos', 'Antes necesitaba que alguien moviera sus brazos; ahora decide adónde ir.'],
  ['torre de Babel', 'Querían alcanzar el cielo y acabaron hablando idiomas distintos.'],
  ['desierto en un reloj de arena', 'Un paisaje de dunas cabe entre dos cristales y cae grano a grano.'],
  ['gato astronauta', 'Lleva casco para respirar y, con suerte, sus nueve vidas todavía completas.'],
  ['museo de noche', 'Cierran las puertas y las piezas de la exhibición parecen cobrar vida.'],
  ['barco en una botella', 'Tiene velas y casco, pero nunca ha salido del vidrio.'],
  ['dragón de origami', 'Con suficientes dobleces, un papel termina con alas y dientes.'],
  ['volcán bajo el hielo', 'La roca fundida esconde su calor debajo de una capa congelada.'],
  ['estación espacial', 'Es una casa que da vueltas alrededor del planeta junto con sus habitantes.'],
  ['robot desarmado', 'Tengo todas las piezas para obedecerte, pero todavía están sobre la mesa.'],
  ['ciudad al revés', 'Aquí mirar hacia el suelo podría hacerte ver los tejados.'],
  ['espejo infinito', 'Cada reflejo guarda otro reflejo un poquito más pequeño.'],
  ['pirata de las nubes', 'Busca tesoros en un barco que necesita viento, pero jamás toca el agua.'],
  ['mapa del tesoro quemado', 'Todavía se ve una X, aunque faltan las esquinas ennegrecidas.'],
  ['castillo de hielo derritiéndose', 'Sus torres transparentes van perdiendo la forma bajo el sol.'],
  ['jardín bioluminiscente', 'Apagas las luces, pero las plantas siguen alumbrando el sendero.'],
  ['reloj de bolsillo embrujado', 'Cabe en tu mano y sus agujas se mueven solas cuando llega la medianoche.'],
  ['sirena robot', 'Tiene escamas metálicas y una voz capaz de volver loco al capitán.'],
  ['detective invisible', 'Resuelve casos sin que nadie pueda verle la cara.'],
  ['cine bajo el agua', 'La película empieza cuando los espectadores se acomodan con sus máscaras de buceo.']
]);

function getRandomWord(room) {
  const pool = room.expert ? expertClues : clues;
  const history = room.expert ? room.expertWords : room.usedWords;
  let available = [...pool.keys()].filter(word => !history.has(word));
  if (!available.length) {
    history.clear();
    available = [...pool.keys()].filter(word => word !== room.currentWord);
  }
  const word = available[Math.floor(Math.random() * available.length)];
  history.add(word);
  return word;
}

function createRoom(code) {
  return {
    code,
    players: [],       // [{id, name, score}]
    state: 'waiting',  // waiting | playing | finished
    round: 0,
    totalRounds: 10,
    drawerIndex: 0,
    currentWord: '',
    usedWords: new Set(),
    expertWords: new Set(),
    timer: null,
    timeLeft: 60
  };
}

function startRound(room) {
  if (rooms.get(room.code) !== room || room.players.length !== 2) return;
  room.round++;
  if (room.round > room.totalRounds) {
    endGame(room);
    return;
  }

  const word = getRandomWord(room);
  room.currentWord = word;
  room.timeLeft = room.roundSeconds;
  room.state = 'playing';
  room.hintUsed = false;

  const drawer = room.players[room.drawerIndex];
  const guesser = room.players[1 - room.drawerIndex];

  // Tell drawer the word
  io.to(drawer.id).emit('role', {
    role: 'drawer',
    word: word,
    round: room.round,
    totalRounds: room.totalRounds
  });

  // Tell guesser to guess
  io.to(guesser.id).emit('role', {
    role: 'guesser',
    round: room.round,
    totalRounds: room.totalRounds,
    wordLength: [...word].length,
    wordPattern: word.split(' ').map(part => [...part].length)
  });

  // Broadcast round start
  io.to(room.code).emit('roundStart', {
    round: room.round,
    totalRounds: room.totalRounds,
    drawerName: drawer.name,
    guesserName: guesser.name,
    timeLeft: room.timeLeft,
    expert: room.expert,
    streak: room.streak,
    scores: room.players.map(p => ({ name: p.name, score: p.score }))
  });

  // Clear canvas for everyone
  io.to(room.code).emit('clearCanvas');

  // Start timer
  clearInterval(room.timer);
  room.timer = setInterval(() => {
    room.timeLeft--;
    io.to(room.code).emit('timerUpdate', room.timeLeft);

    if (room.timeLeft <= 0) {
      clearInterval(room.timer);
      room.streak = 0;
      room.state = 'betweenRounds';
      // Nobody guessed — reveal word
      io.to(room.code).emit('roundEnd', {
        guessed: false,
        word: room.currentWord,
        scores: room.players.map(p => ({ name: p.name, score: p.score }))
      });

      // Switch drawer and start next round after delay
      room.drawerIndex = 1 - room.drawerIndex;
      room.nextRound = setTimeout(() => startRound(room), 3000);
    }
  }, 1000);
}

function endGame(room) {
  clearInterval(room.timer);
  room.state = 'finished';

  const sorted = [...room.players].sort((a, b) => b.score - a.score);
  const winner = sorted[0].score > sorted[1].score ? sorted[0].name : null;

  io.to(room.code).emit('gameOver', {
    winner,
    scores: room.players.map(p => ({ name: p.name, score: p.score }))
  });

}

// --- Socket.IO ---
io.on('connection', (socket) => {
  clearTimeout(disconnectTimers.get(socket.id));
  disconnectTimers.delete(socket.id);
  if (socket.recovered) socket.emit('roomReady');

  function currentRoom() {
    const room = rooms.get(socket.data.roomCode);
    return room?.players.some(player => player.id === socket.id) ? room : undefined;
  }
  registerGames(io, socket, currentRoom, memes, (room, rounds, expert) => {
    room.round = 0;
    room.totalRounds = rounds;
    room.expert = expert;
    room.roundSeconds = expert ? 40 : 60;
    room.streak = 0;
    room.players.forEach(player => { player.score = 0; });
    room.drawerIndex = Math.random() < 0.5 ? 0 : 1;
    io.to(room.code).emit('classicStart');
    startRound(room);
  });

  function sendChat(message) {
    const room = currentRoom();
    if (!room) return;
    const now = Date.now();
    if (now - (socket.data.lastChatAt || 0) < 600) return;
    socket.data.lastChatAt = now;
    const { name } = room.players.find(player => player.id === socket.id);
    io.to(room.code).emit('chatMessage', { name, ...message });
  }

  socket.on('chat', (text) => {
    if (typeof text !== 'string' || !text.trim() || text.length > 250) return;
    sendChat({ text: text.trim() });
  });

  socket.on('meme', (id) => {
    const meme = memes.get(id);
    if (meme) sendChat({ meme });
  });

  socket.on('hint', () => {
    const room = currentRoom();
    if (room?.state !== 'playing' || room.hintUsed ||
        room.players[room.drawerIndex].id === socket.id) return;
    room.hintUsed = true;
    const word = room.currentWord;
    io.to(socket.id).emit('hint', (room.expert ? expertClues : clues).get(word));
  });

  socket.on('createRoom', (name, callback) => {
    if (typeof callback !== 'function') return;
    if (currentRoom() || typeof name !== 'string' || !name.trim() || name.length > 30) {
      return callback({ success: false, error: 'Revisa tu nombre o vuelve al inicio.' });
    }
    const code = generateRoomCode();
    const room = createRoom(code);
    room.players.push({ id: socket.id, name, score: 0 });
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    callback({ success: true, code, playerName: name });
    socket.emit('roomReady');
  });

  socket.on('joinRoom', (data, callback) => {
    if (typeof callback !== 'function') return;
    const { code, name } = data || {};
    if (currentRoom() || typeof code !== 'string' || typeof name !== 'string' ||
        !name.trim() || name.length > 30) {
      return callback({ success: false, error: 'Revisa tu nombre y el código.' });
    }
    const room = rooms.get(code.trim().toUpperCase());

    if (!room) return callback({ success: false, error: 'Sala no encontrada' });
    if (room.players.length >= 2) return callback({ success: false, error: 'Sala llena' });
    if (room.state !== 'waiting') return callback({ success: false, error: 'Juego en curso' });

    room.players.push({ id: socket.id, name, score: 0 });
    socket.join(room.code);
    socket.data.roomCode = room.code;
    callback({ success: true, code: room.code, playerName: name });

    // Notify both players
    io.to(room.code).emit('playerJoined', {
      players: room.players.map(p => p.name)
    });

    room.state = 'menu';
  });

  socket.on('draw', (data) => {
    const room = currentRoom();
    if (room?.state !== 'playing' || room.players[room.drawerIndex].id !== socket.id ||
        !data || typeof data !== 'object') return;
    socket.to(room.code).emit('draw', data);
  });

  socket.on('clearCanvas', () => {
    const room = currentRoom();
    if (room?.state !== 'playing' || room.players[room.drawerIndex].id !== socket.id) return;
    socket.to(room.code).emit('clearCanvas');
  });

  socket.on('guess', (text) => {
    if (typeof text !== 'string' || !text.trim() || text.length > 60) return;
    const room = currentRoom();
    if (!room || room.state !== 'playing') return;

    const guesser = room.players.find(p => p.id === socket.id);
    if (!guesser) return;

    // Don't let the drawer guess
    if (room.players[room.drawerIndex].id === socket.id) return;

    // Broadcast the guess to chat
    io.to(room.code).emit('chatMessage', {
      name: guesser.name,
      text,
      guess: true
    });

    // Check if correct
    const normalizedGuess = normalizeGuess(text);
    const normalizedWord = normalizeGuess(room.currentWord);

    if (normalizedGuess === normalizedWord || guessAliases.get(normalizedWord)?.includes(normalizedGuess)) {
      clearInterval(room.timer);
      room.state = 'betweenRounds';

      // Points: more time left = more points (min 50, max 100)
      room.streak++;
      const bonus = room.expert ? Math.min(30, (room.streak - 1) * 10) : 0;
      const points = Math.max(50, Math.round(50 + (room.timeLeft / room.roundSeconds) * 50)) + bonus;
      guesser.score += points;

      // Drawer also gets some points
      const drawer = room.players[room.drawerIndex];
      drawer.score += Math.round(points / 2);

      io.to(room.code).emit('roundEnd', {
        guessed: true,
        word: room.currentWord,
        guesserName: guesser.name,
        points,
        bonus,
        scores: room.players.map(p => ({ name: p.name, score: p.score }))
      });

      // Switch turns
      room.drawerIndex = 1 - room.drawerIndex;
      room.nextRound = setTimeout(() => startRound(room), 3000);
    }
  });

  socket.on('disconnect', () => {
    const room = currentRoom();
    if (!room) return;
    disconnectTimers.set(socket.id, setTimeout(() => {
      disconnectTimers.delete(socket.id);
      if (rooms.get(room.code) !== room || io.sockets.sockets.has(socket.id)) return;
      clearInterval(room.timer);
      clearTimeout(room.nextRound);
      clearTimeout(room.activity?.timer);
      rooms.delete(room.code);
      io.to(room.code).emit('opponentLeft');
      io.in(room.code).socketsLeave(room.code);
    }, 60000));
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🎨 Dibuja Ya! corriendo en puerto ${PORT}`);
});
