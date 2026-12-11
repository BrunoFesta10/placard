// Ayuda dentro de la app: guía corta, en secciones plegables.
(function(){
  const {$, ic, sheet} = P.U, A = P.A;
  const SECTIONS = [
    ['camera', 'Cargar la ropa', `
      <li>Una prenda por foto, estirada sobre la cama o colgada en una pared lisa. Cuanto más liso el fondo, mejor detecta el color.</li>
      <li>Con luz de día y sin flash: la luz amarilla de noche cambia los colores.</li>
      <li>Podés elegir muchas fotos de la galería juntas. Después las revisás de a una con "Revisar".</li>
      <li>Con la IA activada (Ajustes) también adivina el tipo de prenda, el estampado y qué tan formal es. Lo que corrijas a mano siempre gana.</li>
      <li>Si cargás dos veces la misma prenda, te avisa "¿Repetida?" para que no quede duplicada.</li>`],
    ['sun', 'Hoy: ideas de outfits', `
      <li>Elegí "Hoy" o "Mañana" y la ocasión. Usa el clima de tu ciudad: la sensación térmica del día, o la de la noche para salida y evento.</li>
      <li>Deslizá para ver más ideas. Con las flechitas de cada prenda la cambiás por otra que combine.</li>
      <li>Si algo está para lavar, marcalo en la prenda (o con "Elegir varias"): no la sugiere por 3 días.</li>
      <li>"Con una prenda en especial" arma looks alrededor de algo que quieras usar sí o sí.</li>
      <li>Sin conexión, tocá "Ajustar" y poné la temperatura a mano.</li>`],
    ['heart', 'Cómo aprende tu gusto', `
      <li>Me gusta y no me gusta, los looks guardados, los puntajes con estrellas y lo que anotás en el calendario. Al día siguiente te pregunta qué tal el look de ayer: con un toque de estrellas alcanza.</li>
      <li>El test de estilo (Ajustes → Tu estilo) le da una base desde el primer día: colores, estampados, si sos friolenta.</li>
      <li>Lo más reciente pesa más, así acompaña si cambiás de estilo. Siempre deja una idea distinta para variar.</li>
      <li>En Stats ves lo que aprendió. Si querés empezar de cero: Ajustes → Olvidar gustos aprendidos.</li>`],
    ['cal', 'Calendario y "Me lo pongo"', `
      <li>Tocá "Me lo pongo" en el look del día y queda anotado. Así no te repite la misma ropa dos días seguidos y rescata lo que hace mucho no usás.</li>
      <li>Si te pusiste otra cosa, tocá el día en el calendario y armalo eligiendo las prendas.</li>
      <li>En un día que viene, "Sugerime un look" te arma ideas para esa fecha y lo dejás planeado.</li>
      <li>Podés puntuar cómo te sentiste con el look: eso también le enseña.</li>`],
    ['hanger', 'Ordenar el placard', `
      <li>Buscá por nombre, color o estampado ("jean", "negro", "floral").</li>
      <li>"Elegir varias" sirve para cambiar categoría, ocasión o temporada de muchas prendas juntas, o archivarlas.</li>
      <li>Archivá lo que está guardado por temporada o prestado: no aparece en las ideas pero no se borra.</li>
      <li>Marcá favoritas con el corazón: aparecen un poco más.</li>`],
    ['star', 'Detalles bosteros (y Loki)', `
      <li>Si cargás una prenda azul y amarilla, la app pregunta si es de Boca. Si decís que sí, queda como prenda oficial y hay festejo.</li>
      <li>También la podés marcar a mano en la ficha de la prenda ("Prenda de Boca").</li>
      <li>En Stats ves cuántas tenés y cuántas veces las usaste.</li>
      <li>Loki te acompaña en las pantallas vacías y cuando cargás fotos. Tocalo y salta.</li>`],
    ['cloud', 'Tus datos y el backup', `
      <li>Todo queda solo en este teléfono: fotos, looks y gustos. No se sube a ningún lado.</li>
      <li>Exportá un backup cada tanto (Ajustes → Copia de seguridad) y guardalo en Archivos o iCloud. Con eso lo recuperás en otro teléfono.</li>
      <li>Usala siempre desde el ícono de inicio: Safari y la app instalada guardan los datos por separado.</li>`]
  ];

  A.openHelp = function(){
    const sh = sheet({title: 'Cómo usar Placande', body: `
      <div class="stack">${SECTIONS.map(([icon, t, body], i) => `
        <details class="card help"${i === 0 ? ' open' : ''}><summary>${ic(icon)}<b>${t}</b></summary><ul class="why">${body}</ul></details>`).join('')}</div>
      <div class="row" style="margin-top:16px;gap:8px"><button class="btn" id="hQuiz">${ic('spark')}Test de estilo</button><button class="btn" id="hHow">Cómo elige los outfits</button></div>`});
    $('#hQuiz', sh.el).onclick = () => A.styleQuiz();
    $('#hHow', sh.el).onclick = () => { sh.close(); setTimeout(() => A.openSettings('how'), 330); };
  };
})();
