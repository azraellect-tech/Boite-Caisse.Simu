// Un seul dessin par référence, en unités de 24 × 24. Le premier tracé
// donne le contour, le second les aplats lisibles sur les petites étiquettes.
const goodsIcon=(()=>{
  const drawings={
    FO:[ // Mallette de fournitures
      'M8 7V5Q8 3 10 3H14Q16 3 16 5V7M4 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 4 7ZM2 11Q12 15 22 11',
      'M9.5 11H14.5V16H9.5Z'
    ],
    PA:[ // Carnet à spirales
      'M5 5Q5 3 7 3H18Q20 3 20 5V19Q20 21 18 21H7Q5 21 5 19ZM3 7H7M3 12H7M3 17H7M11 8H16M11 12H15'
    ],
    IN:[ // Écran
      'M4 4H20Q22 4 22 6V15Q22 17 20 17H4Q2 17 2 15V6Q2 4 4 4ZM7 21H17M6 10L8.5 7.5',
      'M3 13H21V16H3ZM10 17H14V21H10Z'
    ],
    IM:[ // Imprimante
      'M6 8V3H18V8M6 17H2V10Q2 8 4 8H20Q22 8 22 10V17H18M6 14H18V21H6ZM10 17.5H14',
      'M17 10H20V12H17Z'
    ],
    TE:[ // T-shirt
      'M8 3Q12 9 16 3L22 7L19 12L17 11V21H7V11L5 12L2 7Z',
      'M11 10H15V13L13 14L11 13Z'
    ],
    EL:[ // Lave-linge
      'M6 2H18Q20 2 20 4V20Q20 22 18 22H6Q4 22 4 20V4Q4 2 6 2ZM4 8H20M8 5H10M16 5H16.3M16.5 15A4.5 4.5 0 1 1 7.5 15A4.5 4.5 0 1 1 16.5 15Z',
      'M8 15Q10 13.5 12 15T16 15A4 4 0 0 1 8 15Z'
    ],
    VE:[ // Verre à pied
      'M6 3H18L19 9A7 7 0 0 1 5 9ZM12 16V22M7 22H17',
      'M5 9Q8 7 12 9T19 9Q18 16 12 16T5 9Z'
    ],
    TU:[ // Trois tuyaux en faisceau
      'M8 17.5A3 3 0 1 1 2 17.5A3 3 0 1 1 8 17.5ZM15 17.5A3 3 0 1 1 9 17.5A3 3 0 1 1 15 17.5ZM11.5 11A3 3 0 1 1 5.5 11A3 3 0 1 1 11.5 11ZM6.6 8.7L13 3.8Q17 1 18 6M10.7 13L17.6 7Q22 5 22 10Q22 11.5 20.5 13L14 19.7'
    ],
    BO:[ // Touret et câble déroulé
      'M6 5H18M6 18H18M9 5V18M12 5V18M15 5V18M9 18Q9 21.5 13 21.5H22',
      'M2 2H6V21H2ZM18 2H22V19H18Z'
    ],
    FU:[ // Fût et cerclages
      'M5 4Q5 2 12 2T19 4V20Q19 22 12 22T5 20ZM5 4Q12 7 19 4M3.5 10Q12 12 20.5 10M3.5 16Q12 18 20.5 16'
    ],
    CI:[ // Cuve sur pieds
      'M9 5V2H15V5M5 5H19Q21 5 21 7V17Q21 19 19 19H5Q3 19 3 17V7Q3 5 5 5ZM6 19V22M18 19V22',
      'M12 7.5Q8.5 12 8.5 13.5A3.5 3.5 0 0 0 15.5 13.5Q15.5 12 12 7.5Z'
    ],
    VI:[ // Vitrage et reflets
      'M3 2H17V18H3ZM21 6V22H7M7 10L11 6M9 14L13 10'
    ],
    MA:[ // Moteur industriel
      'M6 7H17V18H6Q3 18 3 15V10Q3 7 6 7ZM8 7V4H14V7M17 10H22V15H17M7 10V15M10.5 10V15M14 10V15M5 21H18',
      'M7 18H10V21H7ZM13 18H16V21H13Z'
    ],
    PD:[ // Deux caisses sur un même plateau
      'M2 5H10V15H2ZM14 5H22V15H14ZM2 18H22',
      'M5 5H7V9H5ZM17 5H19V9H17ZM2 18H6V21H2ZM10 18H14V21H10ZM18 18H22V21H18Z'
    ],
    SA:[ // Sac de vrac ficelé
      'M9 7L6.5 2.5L11 3.5L13 2L17.5 2.5L15 7Q23 15 20 20Q19 22 12 22T4 20Q1 15 9 7ZM7.5 7H16.5M10 11Q7 14 7.5 17'
    ],
    BL:[ // Lingot de fonte
      'M2 11L13 4L20 6L22 14L11 21L2 18ZM2 11L10 13L20 6M10 13L11 21',
      'M10 13L20 6L22 14L11 21Z'
    ]
  }
  const parcel=['M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22']
  const paths=new Map()
  function svg(sku) {
    const [outline,solid]=drawings[sku] || parcel
    return `<svg data-product="${sku}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="${outline}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${solid?`<path d="${solid}" fill="currentColor"/>`:''}</svg>`
  }
  function badge({sku,color,goods}) {
    return `<i class="rack" style="--route:${color}" title="${goods}" role="img" aria-label="${goods}">${svg(sku)}</i>`
  }
  function draw(ctx,sku,x,y,size) {
    if(!paths.has(sku)) paths.set(sku,(drawings[sku] || parcel).map(d=>new Path2D(d)))
    const [outline,solid]=paths.get(sku)
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(size/24,size/24)
    ctx.lineJoin=ctx.lineCap='round'
    ctx.lineWidth=2
    ctx.strokeStyle=ctx.fillStyle
    ctx.stroke(outline)
    if(solid) ctx.fill(solid)
    ctx.restore()
  }
  return {svg,badge,draw}
})()
