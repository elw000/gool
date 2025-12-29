// Sample exercises library
export const sampleExercises = [
  {
    id: 'sample-1',
    name: 'تمرين رد الفعل السريع',
    fieldType: 'penalty',
    goalkeeperPose: 'normal',
    elements: [
      {
        id: 1,
        type: 'goalkeeper',
        x: 80,
        y: 40,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        pose: 'normal'
      },
      {
        id: 2,
        type: 'cone',
        x: 120,
        y: 30,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 3,
        type: 'cone',
        x: 120,
        y: 50,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 4,
        type: 'arrow',
        x: 120,
        y: 40,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        arrowLength: 40,
        pointerLength: 10,
        pointerWidth: 10
      },
      {
        id: 5,
        type: 'text',
        x: 60,
        y: 20,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        text: 'تمرين رد الفعل',
        fontSize: 14
      }
    ]
  },
  {
    id: 'sample-2',
    name: 'تمرين الحركة الجانبية',
    fieldType: 'half',
    goalkeeperPose: 'low',
    elements: [
      {
        id: 1,
        type: 'goalkeeper',
        x: 100,
        y: 85,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        pose: 'low'
      },
      {
        id: 2,
        type: 'hurdle',
        x: 150,
        y: 80,
        rotation: 45,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 3,
        type: 'hurdle',
        x: 200,
        y: 90,
        rotation: 45,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 4,
        type: 'arrow',
        x: 100,
        y: 85,
        rotation: 30,
        scaleX: 1,
        scaleY: 1,
        arrowLength: 60,
        pointerLength: 12,
        pointerWidth: 12
      },
      {
        id: 5,
        type: 'cone',
        x: 250,
        y: 85,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      }
    ]
  },
  {
    id: 'sample-3',
    name: 'تمرين القفز والاستقبال',
    fieldType: 'full',
    goalkeeperPose: 'normal',
    elements: [
      {
        id: 1,
        type: 'goalkeeper',
        x: 120,
        y: 170,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        pose: 'normal'
      },
      {
        id: 2,
        type: 'hurdle',
        x: 140,
        y: 160,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 3,
        type: 'hurdle',
        x: 140,
        y: 180,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 4,
        type: 'cone',
        x: 180,
        y: 150,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 5,
        type: 'cone',
        x: 180,
        y: 190,
        rotation: 0,
        scaleX: 1,
        scaleY: 1
      },
      {
        id: 6,
        type: 'arrow',
        x: 140,
        y: 170,
        rotation: 45,
        scaleX: 1,
        scaleY: 1,
        arrowLength: 50,
        pointerLength: 10,
        pointerWidth: 10
      },
      {
        id: 7,
        type: 'text',
        x: 100,
        y: 140,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        text: 'قفز واستقبال',
        fontSize: 16
      }
    ]
  }
]

