const ANCHO = 800;
const ALTO = 400;

//  TEXTOS (ARREGLOS de textos)
const TEXTOS_HISTORIA = [
  "Le inyectaré este suero para poder empezar con el tratamiento.",
  "Tengo que apresurarme, no tengo mucho tiempo."
];
const TEXTO_FINAL = "Lograste salvarlo, fue difícil pero valió la pena.";

// Créditos
const CREDITOS = [
  "CRÉDITOS",
  "",
  "Juego creado por: Dylan Leonel Luna y Sofia Giordano",
  "Materia: Programación para medios interactivos orientado a tecnologías web",
  "Profesor: Matias Jauregui Lorda",
  "ENTER para volver"
];

//  VARIABLES GLOBALES DE IMÁGENES Y SONIDOS
let imgJugador, imgPared, imgFondo, imgFinal;
let imgsEnemigos = [];
let imgsHistoria = [];

let sndDisparo, sndExplosion, sndGolpe, sndNivel, sndVictoria, sndDerrota, sndMusica;

let juego;

function preload() {
  // Imágenes
  imgJugador = loadImage("assets/jugador.png");
  imgPared = loadImage("assets/pared.png");
  imgFondo = loadImage("assets/fondo.png");
  imgFinal = loadImage("assets/final.jpg");

  imgsEnemigos[0] = loadImage("assets/enemigo1.png");
  imgsEnemigos[1] = loadImage("assets/enemigo2.png");
  imgsEnemigos[2] = loadImage("assets/enemigo3.png");

  imgsHistoria[0] = loadImage("assets/historia1.jpg");
  imgsHistoria[1] = loadImage("assets/historia2.jpg");

  // Sonidos
  sndDisparo = loadSound("assets/disparo.wav");
  sndExplosion = loadSound("assets/explosion.wav");
  sndGolpe = loadSound("assets/golpe.ogg");
  sndNivel = loadSound("assets/nivel.wav");
  sndVictoria = loadSound("assets/victoria.wav");
  sndDerrota = loadSound("assets/derrota.wav");
  sndMusica = loadSound("assets/musica.mp3");
}

function setup() {
  let cnv = createCanvas(ANCHO, ALTO);
  document.getElementById("contenedor-juego").appendChild(cnv.elt);
  textFont("monospace");
  juego = new Juego();
}

function draw() {
  juego.actualizar();
  juego.dibujar();
}

function keyPressed() {
  userStartAudio();
  juego.teclaPresionada(keyCode, key);
  // evita que flechas y espacio muevan la página
  if (keyCode === 32 || keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) {
    return false;
  }
}

function colisiona(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

//  CLASE NIVEL
//  vidaEnemigo: golpes que aguanta cada bichito
//  velX: velocidad horizontal de los enemigos
//  intervalo: frames entre disparos enemigos (menos = más difícil)
//  velBala: velocidad de las balas enemigas
//  tamBala: tamaño de la bala enemiga
//  paredes: cantidad de paredes destructibles
//  vidaPared: golpes que aguanta cada pared
class Nivel {
  constructor(filas, columnas, vidaEnemigo, velX, intervalo, velBala, tamBala, paredes, vidaPared) {
    this.filas = filas;
    this.columnas = columnas;
    this.vidaEnemigo = vidaEnemigo;
    this.velX = velX;
    this.intervalo = intervalo;
    this.velBala = velBala;
    this.tamBala = tamBala;
    this.paredes = paredes;
    this.vidaPared = vidaPared;
  }
}

//  CLASE BALA
class Bala {
  constructor(x, y, vy, tam, esDelJugador) {
    if (esDelJugador) {
      this.w = 5;
      this.h = 14;
    } else {
      this.w = tam;
      this.h = tam;
    }
    this.x = x - this.w / 2;
    this.y = y;
    this.vy = vy;
    this.esDelJugador = esDelJugador;
    this.activa = true;
  }

  actualizar() {
    this.y += this.vy;
    if (this.y < -20 || this.y > ALTO + 20) {
      this.activa = false;
    }
  }

  dibujar() {
    noStroke();
    if (this.esDelJugador) {
      fill(255, 240, 80);
      rect(this.x, this.y, this.w, this.h, 2);
    } else {
      fill(190, 60, 255);
      ellipse(this.x + this.w / 2, this.y + this.h / 2, this.w, this.h);
      fill(255, 255, 255, 120);
      ellipse(this.x + this.w / 2, this.y + this.h / 2, this.w * 0.4);
    }
  }
}

//  CLASE PARED (destructible)
class Pared {
  constructor(x, y, vida) {
    this.x = x;
    this.y = y;
    this.w = 70;
    this.h = 20;
    this.vida = vida;
    this.vidaMax = vida;
  }

  recibirGolpe() {
    this.vida--;
  }

  estaDestruida() {
    return this.vida <= 0;
  }

  dibujar() {
    // Mientras más dañada, más transparente
    let opacidad = map(this.vida, 0, this.vidaMax, 90, 255);
    tint(255, opacidad);
    image(imgPared, this.x, this.y, this.w, this.h);
    noTint();
  }
}

//  CLASE ENEMIGO (bichito mental)
class Enemigo {
  constructor(x, y, vida, indiceImagen) {
    this.x = x;
    this.y = y;
    this.w = 34;
    this.h = 30;
    this.vida = vida;
    this.vidaMax = vida;
    this.indiceImagen = indiceImagen;
  }

  recibirGolpe() {
    this.vida--;
  }

  estaMuerto() {
    return this.vida <= 0;
  }

  dibujar() {
    image(imgsEnemigos[this.indiceImagen], this.x, this.y, this.w, this.h);

    // Barrita de vida (solo si aguanta más de un golpe)
    if (this.vidaMax > 1) {
      noStroke();
      fill(60);
      rect(this.x, this.y - 6, this.w, 3);
      fill(80, 220, 100);
      rect(this.x, this.y - 6, this.w * (this.vida / this.vidaMax), 3);
    }
  }
}

//  CLASE JUGADOR (el investigador con su pistola)
class Jugador {
  //el constructor fija fija el tamaño, la velocidad y después llama a reiniciar para volver a los valores anteriores
  constructor() {
    this.w = 36;
    this.h = 36;
    this.vel = 5;
    this.reiniciar();
  }
  //pone al jugador en el centro con las stats por default
  reiniciar() {
    this.x = ANCHO / 2 - this.w / 2;
    this.y = ALTO - 50;
    this.vidas = 3;
    this.enfriamiento = 0;
    this.invulnerable = 0;
  }

  actualizar() {
    //pregunta si las flechas o A y D esta presionadas
    if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
      this.x -= this.vel;
    }
    if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
      this.x += this.vel;
    }
    // limite de pantalla
    this.x = constrain(this.x, 0, ANCHO - this.w);

    if (this.enfriamiento > 0) {
      this.enfriamiento--;
    }
    if (this.invulnerable > 0) {
      this.invulnerable--;
    }
  }

  disparar(balas) {
    // solamente dispara si el enfriamiento es 0, para evitar disparos sin parar
    if (this.enfriamiento === 0) {
      //cuando se cumple, se crea una nueva bala al array de balas
      balas.push(new Bala(this.x + this.w / 2, this.y, -8, 0, true));
      this.enfriamiento = 15;
      sndDisparo.play();
    }
  }

  recibirGolpe() {
    //si la invulnerabilidad esta activa, no sucede nada, si esta inactiva, resta daño
    if (this.invulnerable > 0) {
      return;
    }
    this.vidas--;
    this.invulnerable = 120;  // 2 segundos de invulnerabilidad
    sndGolpe.play();
  }

  dibujar() {
    // Parpadea mientras es invulnerable
    if (this.invulnerable > 0 && frameCount % 8 < 4) {
      return;
    }
    image(imgJugador, this.x, this.y, this.w, this.h);
  }
}

//  CLASE JUEGO
class Juego {
  constructor() {
    this.estado = "menu";
    this.pasoHistoria = 0;
    this.jugador = new Jugador();
    this.enemigos = [];
    this.balas = [];
    this.paredes = [];

    // ARREGLO de objetos Nivel (uno por nivel, más difícil cada vez)
    this.niveles = [];
    this.niveles[0] = new Nivel(3, 8, 1, 0.7, 110, 2.5, 6, 0, 0);
    this.niveles[1] = new Nivel(3, 8, 2, 1.0, 80, 3, 8, 3, 5);
    this.niveles[2] = new Nivel(4, 8, 3, 1.3, 60, 3.5, 9, 4, 7);

    this.nivel = 0; // índice en el arreglo niveles
    this.dirX = 1;
    this.temporizador = 0;
    this.puntos = 0;
    this.contadorDisparoEnemigo = 0;
  }

  empezarPartida() {
    this.puntos = 0;
    this.jugador.reiniciar();
    this.cargarNivel(0);
    if (!sndMusica.isPlaying()) {
      sndMusica.setVolume(0.3);
      sndMusica.loop();
    }
  }

  cargarNivel(indice) {
    this.nivel = indice;
    let cfg = this.niveles[indice];
    this.enemigos = [];
    this.balas = [];
    this.paredes = [];
    this.dirX = 1;
    this.contadorDisparoEnemigo = 0;
    this.jugador.x = ANCHO / 2 - this.jugador.w / 2;

    // Enemigos en formación (grilla)
    let separacionX = 60;
    let inicioX = (ANCHO - (cfg.columnas - 1) * separacionX - 34) / 2;
    for (let f = 0; f < cfg.filas; f++) {
      for (let c = 0; c < cfg.columnas; c++) {
        this.enemigos.push(new Enemigo(inicioX + c * separacionX, 40 + f * 38, cfg.vidaEnemigo, indice));
      }
    }

    // Paredes destructibles repartidas en el ancho
    for (let i = 0; i < cfg.paredes; i++) {
      let x = (ANCHO / cfg.paredes) * (i + 0.5) - 35;
      this.paredes.push(new Pared(x, 280, cfg.vidaPared));
    }

    this.estado = "jugando";
  }

  teclaPresionada(codigo, tecla) {
    // R reinicia el juego
    if (tecla === "r" || tecla === "R") {
      this.empezarPartida();
      return;
    }

    if (this.estado === "menu") {
      if (codigo === ENTER) {
        this.pasoHistoria = 0;
        this.estado = "historia";
      }
      if (tecla === "i" || tecla === "I") {
        this.estado = "instrucciones";
      }
      if (tecla === "c" || tecla === "C") {
        this.estado = "creditos";
      }
    } else if (this.estado === "historia") {
      if (codigo === ENTER || codigo === 32) {
        this.pasoHistoria++;
        if (this.pasoHistoria >= TEXTOS_HISTORIA.length) {
          this.empezarPartida();
        }
      }
      if (codigo === ESCAPE) {
        this.empezarPartida();
      }
    } else if (this.estado === "instrucciones" || this.estado === "creditos") {
      if (codigo === ESCAPE || codigo === ENTER) {
        this.estado = "menu";
      }
    } else if (this.estado === "jugando") {
      if (codigo === 32) {
        this.jugador.disparar(this.balas);
      }
      if (codigo === ESCAPE) {
        this.estado = "menu";
      }
    } else if (this.estado === "gameover" || this.estado === "victoria") {
      if (codigo === ENTER) {
        this.estado = "menu";
      }
    }
  }

  actualizar() {
    if (this.estado === "nivelCompleto") {
      this.temporizador--;
      if (this.temporizador <= 0) {
        this.cargarNivel(this.nivel + 1);
      }
      return;
    }
    if (this.estado !== "jugando") {
      return;
    }

    let cfg = this.niveles[this.nivel];
    this.jugador.actualizar();
    if (keyIsDown(32)) {
      this.jugador.disparar(this.balas);
    }

    this.moverEnemigos(cfg);
    this.dispararEnemigos(cfg);

    for (let i = 0; i < this.balas.length; i++) {
      this.balas[i].actualizar();
    }
    this.resolverColisiones();
    this.limpiarObjetos();

    // ¿Perdió?
    if (this.jugador.vidas <= 0) {
      this.terminar("gameover", sndDerrota);
      return;
    }
    // ¿Un enemigo llegó demasiado abajo o tocó al jugador?
    for (let i = 0; i < this.enemigos.length; i++) {
      let e = this.enemigos[i];
      if (e.y + e.h >= 280 || colisiona(e, this.jugador)) {
        this.jugador.vidas = 0;
        this.terminar("gameover", sndDerrota);
        return;
      }
    }
    // ¿Ganó el nivel?
    if (this.enemigos.length === 0) {
      if (this.nivel === this.niveles.length - 1) {
        this.terminar("victoria", sndVictoria);
      } else {
        this.estado = "nivelCompleto";
        this.temporizador = 120;
        sndNivel.play();
      }
    }
  }

  terminar(nuevoEstado, sonido) {
    this.estado = nuevoEstado;
    sndMusica.stop();
    sonido.play();
  }

  // Elimina de los arreglos los objetos destruidos
  limpiarObjetos() {
    for (let i = this.balas.length - 1; i >= 0; i--) {
      if (this.balas[i].activa === false) {
        this.balas.splice(i, 1);
      }
    }
    for (let i = this.enemigos.length - 1; i >= 0; i--) {
      if (this.enemigos[i].estaMuerto()) {
        this.enemigos.splice(i, 1);
      }
    }
    for (let i = this.paredes.length - 1; i >= 0; i--) {
      if (this.paredes[i].estaDestruida()) {
        this.paredes.splice(i, 1);
      }
    }
  }

  moverEnemigos(cfg) {
    // Se aceleran a medida que quedan menos
    let total = cfg.filas * cfg.columnas;
    let factor = 1 + ((total - this.enemigos.length) / total) * 0.5;
    let dx = this.dirX * cfg.velX * factor;

    let tocaBorde = false;
    for (let i = 0; i < this.enemigos.length; i++) {
      let e = this.enemigos[i];
      e.x += dx;
      if (e.x < 8 || e.x + e.w > ANCHO - 8) {
        tocaBorde = true;
      }
    }
    if (tocaBorde) {
      this.dirX *= -1;
      for (let i = 0; i < this.enemigos.length; i++) {
        this.enemigos[i].x += this.dirX * 4;
        // baja un escalón
        this.enemigos[i].y += 5;
      }
    }
  }

  dispararEnemigos(cfg) {
    this.contadorDisparoEnemigo++;
    if (this.contadorDisparoEnemigo >= cfg.intervalo && this.enemigos.length > 0) {
      this.contadorDisparoEnemigo = 0;
      // Elige un enemigo al azar
      let e = this.enemigos[int(random(this.enemigos.length))];
      this.balas.push(new Bala(e.x + e.w / 2, e.y + e.h, cfg.velBala, cfg.tamBala, false));
    }
  }

  resolverColisiones() {
    for (let i = 0; i < this.balas.length; i++) {
      let b = this.balas[i];
      if (b.activa === false) {
        continue;
      }

      // Las balas chocan contra las paredes (de ambos bandos)
      for (let j = 0; j < this.paredes.length; j++) {
        let p = this.paredes[j];
        if (p.estaDestruida() === false && colisiona(b, p)) {
          p.recibirGolpe();
          b.activa = false;
          break;
        }
      }
      if (b.activa === false) {
        continue;
      }

      if (b.esDelJugador) {
        // Bala del jugador contra enemigos
        for (let k = 0; k < this.enemigos.length; k++) {
          let e = this.enemigos[k];
          if (e.estaMuerto() === false && colisiona(b, e)) {
            e.recibirGolpe();
            b.activa = false;
            if (e.estaMuerto()) {
              this.puntos += 10 * (this.nivel + 1);
              sndExplosion.play();
            }
            break;
          }
        }
      } else if (colisiona(b, this.jugador)) {
        // Bala enemiga contra el jugador
        b.activa = false;
        this.jugador.recibirGolpe();
      }
    }
  }

  dibujar() {
    image(imgFondo, 0, 0, ANCHO, ALTO);

    if (this.estado === "menu") {
      this.dibujarMenu();
    } else if (this.estado === "historia") {
      this.dibujarHistoria();
    } else if (this.estado === "instrucciones") {
      this.dibujarInstrucciones();
    } else if (this.estado === "creditos") {
      this.dibujarLineas(CREDITOS, 50, 17);
    } else {
      this.dibujarJuego();
      if (this.estado === "nivelCompleto") {
        this.panel("¡NIVEL " + (this.nivel + 1) + " SUPERADO!", "Preparate para el siguiente...");
      } else if (this.estado === "gameover") {
        this.panel("GAME OVER", "Puntaje: " + this.puntos + "   |   R: reiniciar   ENTER: menú");
      } else if (this.estado === "victoria") {
        this.dibujarFinal();
      }
    }
  }

  // Texto en un cuadro semitransparente al pie de la pantalla
  cajaTexto(contenido, pie) {
    noStroke();
    fill(0, 0, 0, 190);
    rect(30, ALTO - 120, ANCHO - 60, 95, 10);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(20);
    text(contenido, 50, ALTO - 115, ANCHO - 100, 70);
    fill(170);
    textSize(12);
    text(pie, ANCHO / 2, ALTO - 35);
  }

  dibujarHistoria() {
    image(imgsHistoria[this.pasoHistoria], 0, 0, ANCHO, ALTO);
    this.cajaTexto("“" + TEXTOS_HISTORIA[this.pasoHistoria] + "”",
      "ENTER / ESPACIO: continuar   |   ESC: saltear");
  }

  dibujarFinal() {
    image(imgFinal, 0, 0, ANCHO, ALTO);
    noStroke();
    fill(255, 220, 90);
    textAlign(CENTER, CENTER);
    textSize(36);
    text("¡GANASTE!", ANCHO / 2, 40);
    this.cajaTexto("“" + TEXTO_FINAL + "”",
      "Puntaje: " + this.puntos + "   |   R: jugar de nuevo   ENTER: menú");
  }

  dibujarJuego() {
    for (let i = 0; i < this.paredes.length; i++) {
      this.paredes[i].dibujar();
    }
    for (let i = 0; i < this.enemigos.length; i++) {
      this.enemigos[i].dibujar();
    }
    for (let i = 0; i < this.balas.length; i++) {
      this.balas[i].dibujar();
    }
    this.jugador.dibujar();

    // HUD
    noStroke();
    fill(255);
    textAlign(LEFT, TOP);
    textSize(14);
    text("Nivel " + (this.nivel + 1) + "/" + this.niveles.length, 10, 8);
    text("Puntos: " + this.puntos, 120, 8);
    text("Vidas:", 260, 8);
    for (let i = 0; i < 3; i++) {
      if (i < this.jugador.vidas) {
        fill(255, 70, 90);
      } else {
        fill(60);
      }
      rect(315 + i * 20, 8, 14, 14, 3);
    }
    fill(180);
    textAlign(RIGHT, TOP);
    text("R: reiniciar | ESC: menú", ANCHO - 10, 8);
  }

  panel(titulo, subtitulo) {
    noStroke();
    fill(0, 0, 0, 170);
    rect(0, 0, ANCHO, ALTO);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(40);
    text(titulo, ANCHO / 2, ALTO / 2 - 20);
    textSize(16);
    text(subtitulo, ANCHO / 2, ALTO / 2 + 30);
  }

  dibujarMenu() {
    textAlign(CENTER, CENTER);
    noStroke();
    fill(190, 90, 255);
    textSize(34);
    text("Catatonia", ANCHO / 2, 90);
    fill(255);
    textSize(18);
    text("ENTER  ->  Jugar", ANCHO / 2, 180);
    text("I  ->  Instrucciones", ANCHO / 2, 215);
    text("C  ->  Créditos", ANCHO / 2, 250);
    fill(160);
    textSize(13);
    text("R reinicia el juego en cualquier momento", ANCHO / 2, 340);
  }

  dibujarInstrucciones() {
    let lineas = [
      "INSTRUCCIONES",
      "",
      "Flechas  o  A / D  ->  mover al investigador",
      "ESPACIO  ->  disparar (mantené para ráfaga)",
      "R  ->  reiniciar el juego",
      "ESC  ->  volver al menú",
      "",
      "Eliminá a todos los bichitos mentales para pasar de nivel.",
      "Con cada nivel tienen más vida y disparan más fuerte.",
      "En los niveles 2 y 3 hay paredes destructibles que tapan los tiros.",
      "Si te golpean 3 veces o te alcanzan, perdés.",
      "",
      "ENTER para volver"
    ];
    this.dibujarLineas(lineas, 40, 15);
  }

  // Dibuja un arreglo de textos, uno debajo del otro
  dibujarLineas(lineas, yInicial, tam) {
    noStroke();
    textAlign(CENTER, TOP);
    for (let i = 0; i < lineas.length; i++) {
      let y = yInicial + i * (tam + 8);
      if (i === 0) {
        fill(190, 90, 255);
        textSize(26);
      } else {
        fill(235);
        textSize(tam);
        y = y + 12;
      }
      text(lineas[i], ANCHO / 2, y);
    }
  }
}