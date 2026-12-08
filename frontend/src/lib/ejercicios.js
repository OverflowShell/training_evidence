// Catálogo de ejercicios para la calculadora de volumen.
//
// El estudio de Pelland et al. 2026 no define una lista de ejercicios:
// clasifica las series por músculo en directas (1) e indirectas (0.5)
// y compara métodos de conteo. Este catálogo aplica ese principio a
// los ejercicios más comunes: cada uno declara sus músculos directos
// e indirectos, y se agrupa por el músculo principal para navegarlo.

export const MUSCULOS = [
  'Pecho', 'Espalda', 'Trapecios', 'Hombros', 'Bíceps', 'Tríceps',
  'Antebrazos', 'Cuádriceps', 'Isquiotibiales', 'Glúteos',
  'Aductores', 'Gemelos', 'Abdomen',
];

const E = (nombre, grupo, directos, indirectos = []) => ({ nombre, grupo, directos, indirectos });

export const EJERCICIOS = [
  // Pecho
  E('Press banca', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press banca con mancuernas', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press inclinado con barra', 'Pecho', ['Pecho'], ['Hombros', 'Tríceps']),
  E('Press inclinado con mancuernas', 'Pecho', ['Pecho'], ['Hombros', 'Tríceps']),
  E('Press declinado con barra', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press declinado con mancuernas', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press neutro con mancuernas', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press en máquina', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press en multipower (Smith)', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Aperturas con mancuernas', 'Pecho', ['Pecho'], ['Hombros']),
  E('Aperturas en polea (cruces)', 'Pecho', ['Pecho'], ['Hombros']),
  E('Pec deck', 'Pecho', ['Pecho'], []),
  E('Fondos en paralelas', 'Pecho', ['Pecho', 'Tríceps'], ['Hombros']),
  E('Flexiones', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Flexiones declinadas', 'Pecho', ['Pecho'], ['Tríceps', 'Hombros']),
  E('Press hex (agarre cerrado)', 'Pecho', ['Pecho'], ['Tríceps']),
  E('Cruces en polea baja', 'Pecho', ['Pecho'], ['Hombros']),
  E('Press landmine', 'Pecho', ['Pecho', 'Hombros'], ['Tríceps']),

  // Espalda
  E('Dominadas', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Jalón al pecho', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Jalón agarre neutro', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Remo con barra', 'Espalda', ['Espalda'], ['Bíceps', 'Hombros']),
  E('Remo con mancuerna', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Remo en polea baja', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Remo en máquina', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Remo T', 'Espalda', ['Espalda'], ['Bíceps', 'Trapecios']),
  E('Pullover en polea', 'Espalda', ['Espalda'], ['Tríceps']),
  E('Hiperextensiones', 'Espalda', ['Espalda'], ['Glúteos', 'Isquiotibiales']),
  E('Dominadas supinas (chin-ups)', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Jalón unilateral en polea', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Remo con pecho apoyado', 'Espalda', ['Espalda'], ['Bíceps', 'Trapecios']),
  E('Remo agarre supino', 'Espalda', ['Espalda'], ['Bíceps']),
  E('Rack pull (peso muerto parcial)', 'Espalda', ['Espalda', 'Trapecios'], ['Isquiotibiales', 'Glúteos']),

  // Trapecios
  E('Encogimientos con barra', 'Trapecios', ['Trapecios'], ['Espalda']),
  E('Encogimientos con mancuernas', 'Trapecios', ['Trapecios'], ['Espalda']),
  E('Encogimientos tras la espalda', 'Trapecios', ['Trapecios'], ['Espalda']),
  E('Face pull', 'Trapecios', ['Trapecios', 'Hombros'], ['Espalda']),

  // Hombros
  E('Press militar', 'Hombros', ['Hombros'], ['Tríceps']),
  E('Press militar con mancuernas', 'Hombros', ['Hombros'], ['Tríceps']),
  E('Press Arnold', 'Hombros', ['Hombros'], ['Tríceps']),
  E('Press de hombros en máquina', 'Hombros', ['Hombros'], ['Tríceps']),
  E('Elevaciones laterales con mancuernas', 'Hombros', ['Hombros'], []),
  E('Elevaciones laterales en polea', 'Hombros', ['Hombros'], []),
  E('Elevaciones frontales', 'Hombros', ['Hombros'], []),
  E('Pájaros (posteriores)', 'Hombros', ['Hombros'], ['Trapecios']),
  E('Pec deck inverso (posteriores)', 'Hombros', ['Hombros'], ['Trapecios', 'Espalda']),
  E('Posteriores en polea', 'Hombros', ['Hombros'], ['Trapecios']),
  E('Elevaciones laterales en máquina', 'Hombros', ['Hombros'], []),
  E('Remo al mentón', 'Hombros', ['Hombros'], ['Bíceps', 'Trapecios']),

  // Bíceps
  E('Curl con barra', 'Bíceps', ['Bíceps'], ['Antebrazos']),
  E('Curl con mancuernas', 'Bíceps', ['Bíceps'], []),
  E('Curl alterno', 'Bíceps', ['Bíceps'], []),
  E('Curl martillo', 'Bíceps', ['Bíceps', 'Antebrazos'], []),
  E('Curl inclinado', 'Bíceps', ['Bíceps'], []),
  E('Curl predicador', 'Bíceps', ['Bíceps'], []),
  E('Curl en polea', 'Bíceps', ['Bíceps'], []),
  E('Curl concentrado', 'Bíceps', ['Bíceps'], []),
  E('Curl araña', 'Bíceps', ['Bíceps'], []),
  E('Curl Zottman', 'Bíceps', ['Bíceps', 'Antebrazos'], []),
  E('Curl bayesiano', 'Bíceps', ['Bíceps'], []),
  E('Curl barra Z', 'Bíceps', ['Bíceps'], ['Antebrazos']),
  E('Curl en máquina', 'Bíceps', ['Bíceps'], []),
  E('Curl en polea tras el cuerpo', 'Bíceps', ['Bíceps'], []),

  // Tríceps
  E('Press francés', 'Tríceps', ['Tríceps'], []),
  E('Extensión tras la cabeza con mancuerna', 'Tríceps', ['Tríceps'], []),
  E('Extensión katana (polea tras nuca)', 'Tríceps', ['Tríceps'], []),
  E('Extensión en polea con barra', 'Tríceps', ['Tríceps'], []),
  E('Extensión en polea con cuerda', 'Tríceps', ['Tríceps'], []),
  E('Press cerrado', 'Tríceps', ['Tríceps'], ['Pecho', 'Hombros']),
  E('Fondos entre bancos', 'Tríceps', ['Tríceps'], ['Pecho', 'Hombros']),
  E('Patada de tríceps', 'Tríceps', ['Tríceps'], []),
  E('Extensión en máquina', 'Tríceps', ['Tríceps'], []),
  E('Extensión unilateral en polea', 'Tríceps', ['Tríceps'], []),
  E('Press JM', 'Tríceps', ['Tríceps'], ['Pecho', 'Hombros']),
  E('Fondos en máquina', 'Tríceps', ['Tríceps'], ['Pecho', 'Hombros']),

  // Antebrazos
  E('Curl de muñeca', 'Antebrazos', ['Antebrazos'], []),
  E('Extensión de muñeca', 'Antebrazos', ['Antebrazos'], []),
  E('Rodillo de muñeca', 'Antebrazos', ['Antebrazos'], []),
  E('Paseo del granjero', 'Antebrazos', ['Antebrazos'], ['Espalda', 'Trapecios', 'Abdomen']),
  E('Pronación y supinación con mancuerna', 'Antebrazos', ['Antebrazos'], []),
  E('Agarre con discos (pinch)', 'Antebrazos', ['Antebrazos'], []),

  // Cuádriceps
  E('Sentadilla con barra', 'Cuádriceps', ['Cuádriceps'], ['Glúteos', 'Isquiotibiales']),
  E('Sentadilla frontal', 'Cuádriceps', ['Cuádriceps'], ['Glúteos', 'Abdomen']),
  E('Sentadilla en Smith', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Sentadilla hack', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Sentadilla goblet', 'Cuádriceps', ['Cuádriceps'], ['Glúteos', 'Abdomen']),
  E('Sentadilla búlgara', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Prensa de piernas', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Zancadas', 'Cuádriceps', ['Cuádriceps'], ['Glúteos', 'Isquiotibiales']),
  E('Subida al cajón (step-up)', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Extensión de cuádriceps', 'Cuádriceps', ['Cuádriceps'], []),
  E('Zancada inversa', 'Cuádriceps', ['Cuádriceps'], ['Glúteos', 'Isquiotibiales']),
  E('Sentadilla belt squat', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),
  E('Sentadilla sissy', 'Cuádriceps', ['Cuádriceps'], []),
  E('Prensa unilateral', 'Cuádriceps', ['Cuádriceps'], ['Glúteos']),

  // Isquiotibiales
  E('Peso muerto', 'Isquiotibiales', ['Isquiotibiales', 'Glúteos'], ['Espalda', 'Cuádriceps']),
  E('Peso muerto rumano', 'Isquiotibiales', ['Isquiotibiales'], ['Glúteos', 'Espalda']),
  E('Peso muerto piernas rígidas', 'Isquiotibiales', ['Isquiotibiales'], ['Glúteos', 'Espalda']),
  E('Curl femoral', 'Isquiotibiales', ['Isquiotibiales'], []),
  E('Curl femoral sentado', 'Isquiotibiales', ['Isquiotibiales'], []),
  E('Curl nórdico', 'Isquiotibiales', ['Isquiotibiales'], ['Gemelos']),
  E('Buenos días', 'Isquiotibiales', ['Isquiotibiales'], ['Glúteos', 'Espalda']),
  E('Curl femoral de pie', 'Isquiotibiales', ['Isquiotibiales'], []),
  E('Peso muerto con mancuernas', 'Isquiotibiales', ['Isquiotibiales'], ['Glúteos', 'Espalda']),

  // Glúteos
  E('Hip thrust', 'Glúteos', ['Glúteos'], ['Isquiotibiales']),
  E('Puente de glúteo', 'Glúteos', ['Glúteos'], ['Isquiotibiales']),
  E('Patada de glúteo en polea', 'Glúteos', ['Glúteos'], []),
  E('Abducción en máquina', 'Glúteos', ['Glúteos'], []),
  E('Sentadilla sumo', 'Glúteos', ['Glúteos', 'Cuádriceps'], ['Aductores', 'Isquiotibiales']),
  E('Peso muerto sumo', 'Glúteos', ['Glúteos', 'Cuádriceps'], ['Isquiotibiales', 'Aductores', 'Espalda']),
  E('Frog pump', 'Glúteos', ['Glúteos'], []),
  E('Hip thrust unilateral', 'Glúteos', ['Glúteos'], ['Isquiotibiales']),
  E('Abducción en polea', 'Glúteos', ['Glúteos'], []),
  E('Extensión de cadera en máquina', 'Glúteos', ['Glúteos'], ['Isquiotibiales']),

  // Aductores
  E('Aducción en máquina', 'Aductores', ['Aductores'], []),
  E('Aducción en polea', 'Aductores', ['Aductores'], []),
  E('Sentadilla cosaca', 'Aductores', ['Aductores', 'Cuádriceps'], ['Glúteos']),
  E('Plancha Copenhague', 'Aductores', ['Aductores'], ['Abdomen']),

  // Gemelos
  E('Gemelos de pie', 'Gemelos', ['Gemelos'], []),
  E('Gemelos sentado', 'Gemelos', ['Gemelos'], []),
  E('Gemelos en prensa', 'Gemelos', ['Gemelos'], []),
  E('Elevación de gemelos unilateral', 'Gemelos', ['Gemelos'], []),
  E('Gemelos en máquina hack', 'Gemelos', ['Gemelos'], []),
  E('Elevación de gemelos en escalón', 'Gemelos', ['Gemelos'], []),

  // Abdomen
  E('Crunch', 'Abdomen', ['Abdomen'], []),
  E('Crunch en polea', 'Abdomen', ['Abdomen'], []),
  E('Elevación de piernas', 'Abdomen', ['Abdomen'], []),
  E('Crunch inverso', 'Abdomen', ['Abdomen'], []),
  E('Rueda abdominal', 'Abdomen', ['Abdomen'], ['Espalda']),
  E('Plancha', 'Abdomen', ['Abdomen'], []),
  E('Giro ruso', 'Abdomen', ['Abdomen'], []),
  E('Elevación de rodillas colgado', 'Abdomen', ['Abdomen'], []),
  E('Crunch en máquina', 'Abdomen', ['Abdomen'], []),
  E('Plancha lateral', 'Abdomen', ['Abdomen'], []),
  E('Dead bug', 'Abdomen', ['Abdomen'], []),
];

// Estructuras de rutina (splits). Cada día sugiere los grupos
// musculares típicos de esa sesión; el usuario puede agregar
// cualquier ejercicio a cualquier día.
const EMPUJE = ['Pecho', 'Hombros', 'Tríceps'];
const TIRON = ['Espalda', 'Trapecios', 'Bíceps', 'Antebrazos'];
const PIERNA = ['Cuádriceps', 'Isquiotibiales', 'Glúteos', 'Aductores', 'Gemelos'];
const TORSO = ['Pecho', 'Espalda', 'Trapecios', 'Hombros', 'Bíceps', 'Tríceps', 'Antebrazos'];
const CUERPO = [...MUSCULOS];
const D = (nombre, grupos) => ({ nombre, grupos });

export const SPLITS = [
  {
    id: 'libre', nombre: 'Rutina libre',
    descripcion: 'Sin días: agregas ejercicios con series y sesiones por semana, como hasta ahora.',
    dias: [],
  },
  {
    id: 'fullbody', nombre: 'Full Body',
    descripcion: 'Cuerpo completo 3 días por semana: frecuencia alta, volumen por sesión moderado.',
    dias: [D('Cuerpo completo A', CUERPO), D('Cuerpo completo B', CUERPO), D('Cuerpo completo C', CUERPO)],
  },
  {
    id: 'ul', nombre: 'Torso / Pierna (UL)',
    descripcion: 'Torso y pierna alternados, 4 días: cada grupo se entrena 2 veces por semana.',
    dias: [D('Torso A', TORSO), D('Pierna A', PIERNA), D('Torso B', TORSO), D('Pierna B', PIERNA)],
  },
  {
    id: 'ppl', nombre: 'PPL',
    descripcion: 'Empuje, tirón y pierna en 3 días: frecuencia 1 por grupo, sesiones largas.',
    dias: [D('Empuje', EMPUJE), D('Tirón', TIRON), D('Pierna', PIERNA)],
  },
  {
    id: 'ppl2', nombre: 'PPL ×2',
    descripcion: 'PPL repetido 2 veces (6 días): frecuencia 2 por grupo con volumen repartido.',
    dias: [D('Empuje A', EMPUJE), D('Tirón A', TIRON), D('Pierna A', PIERNA), D('Empuje B', EMPUJE), D('Tirón B', TIRON), D('Pierna B', PIERNA)],
  },
  {
    id: 'ppl-ul', nombre: 'PPL + UL',
    descripcion: 'Combinación de 5 días: PPL más torso y pierna. El torso suma una segunda sesión de tren superior.',
    dias: [D('Empuje', EMPUJE), D('Tirón', TIRON), D('Pierna', PIERNA), D('Torso', TORSO), D('Pierna B', PIERNA)],
  },
  {
    id: 'fb-ul', nombre: 'Full Body + UL',
    descripcion: 'Combinación de 4 días: dos sesiones de cuerpo completo más torso y pierna.',
    dias: [D('Cuerpo completo A', CUERPO), D('Torso', TORSO), D('Pierna', PIERNA), D('Cuerpo completo B', CUERPO)],
  },
  {
    id: 'pushpull', nombre: 'Empuje / Tirón',
    descripcion: '4 días: empuje incluye cuádriceps y gemelos; tirón incluye cadena posterior y espalda.',
    dias: [
      D('Empuje A', [...EMPUJE, 'Cuádriceps', 'Gemelos']),
      D('Tirón A', [...TIRON, 'Isquiotibiales', 'Glúteos', 'Aductores']),
      D('Empuje B', [...EMPUJE, 'Cuádriceps', 'Gemelos']),
      D('Tirón B', [...TIRON, 'Isquiotibiales', 'Glúteos', 'Aductores']),
    ],
  },
  {
    id: 'arnold', nombre: 'Arnold',
    descripcion: 'Pecho+espalda, hombros+brazos y pierna, repetidos 2 veces (6 días).',
    dias: [
      D('Pecho + Espalda A', ['Pecho', 'Espalda']),
      D('Hombros + Brazos A', ['Hombros', 'Bíceps', 'Tríceps', 'Antebrazos']),
      D('Pierna A', PIERNA),
      D('Pecho + Espalda B', ['Pecho', 'Espalda']),
      D('Hombros + Brazos B', ['Hombros', 'Bíceps', 'Tríceps', 'Antebrazos']),
      D('Pierna B', PIERNA),
    ],
  },
  {
    id: 'bro', nombre: 'Bro split (Weider)',
    descripcion: 'Un grupo principal por día en 5 días: frecuencia 1, mucho volumen por sesión.',
    dias: [
      D('Pecho', ['Pecho', 'Tríceps']),
      D('Espalda', ['Espalda', 'Trapecios', 'Bíceps']),
      D('Pierna', PIERNA),
      D('Hombros', ['Hombros', 'Trapecios']),
      D('Brazos', ['Bíceps', 'Tríceps', 'Antebrazos']),
    ],
  },
];

// Nombres de la primera versión de la calculadora, para no perder
// rutinas guardadas en el navegador.
export const ALIAS_ANTIGUOS = {
  'Aperturas / pec deck': 'Pec deck',
  'Dominadas / jalón al pecho': 'Dominadas',
  'Elevaciones laterales': 'Elevaciones laterales con mancuernas',
  'Curl de bíceps': 'Curl con barra',
  'Tríceps en polea': 'Extensión en polea con barra',
  'Crunch / plancha': 'Crunch',
};
