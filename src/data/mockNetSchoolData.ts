export interface NetSchoolAttachment {
  id: number;
  name: string;
  sizeLabel: string;
}

export interface NetSchoolAssignment {
  id: number;
  type: string;
  title: string;
  weight: number;
  mark?: number;
  completed?: boolean;
  dutyMark?: boolean;
  attachments?: NetSchoolAttachment[];
}

export interface NetSchoolLesson {
  id: number;
  number: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
  roomChanged?: boolean;
  assignments: NetSchoolAssignment[];
}

export interface NetSchoolDay {
  isoDate: string;
  weekdayName: string;
  shortDate: string;
  fullLabel: string;
  isToday?: boolean;
  lessonCount: number;
  timeSpan: string;
  lessons: NetSchoolLesson[];
  weekMarks: number[];
}

export interface TermSubjectGrade {
  subject: string;
  marks: { value: number; weight: number }[];
  average: number;
}

export interface NetSchoolAnnouncementItem {
  id: number;
  title: string;
  body: string;
  author: string;
  date: string;
  attachment?: string;
}

export interface PushPreset {
  id: string;
  label: string;
  category: 'NETSCHOOL_GRADE' | 'NETSCHOOL_HOMEWORK' | 'NETSCHOOL_SCHEDULE';
  title: string;
  subtitle: string;
  body: string;
  subject: string;
  mark?: number;
  weight?: number;
  room?: string;
  lessonId?: number;
}

export const INITIAL_WEEK_DAYS: NetSchoolDay[] = [
  {
    isoDate: '2026-12-04',
    weekdayName: 'Пятница',
    shortDate: '4 дек.',
    fullLabel: '4 декабря',
    isToday: true,
    lessonCount: 8,
    timeSpan: '08:00 - 13:25',
    weekMarks: [5, 4],
    lessons: [
      {
        id: 101,
        number: 1,
        startTime: '08:00',
        endTime: '08:40',
        subject: 'Литература',
        teacher: 'Волкова Н. И.',
        room: '341',
        assignments: [
          {
            id: 5001,
            type: 'Домашнее задание',
            title: 'дз в тетради',
            weight: 1,
            completed: false,
          },
        ],
      },
      {
        id: 102,
        number: 2,
        startTime: '08:55',
        endTime: '09:35',
        subject: 'Информатика',
        teacher: 'Орлов А. С.',
        room: '112',
        assignments: [
          {
            id: 5002,
            type: 'Домашнее задание',
            title: 'ЯУ Домашнее задание «Добавление элементов на экран»',
            weight: 1,
            completed: false,
            attachments: [{ id: 901, name: 'task_ui_swift.pdf', sizeLabel: '310 КБ' }],
          },
        ],
      },
      {
        id: 103,
        number: 3,
        startTime: '08:55',
        endTime: '09:35',
        subject: 'Иностранный (английский) язык',
        teacher: 'Романова К. Л.',
        room: '431',
        assignments: [
          {
            id: 5003,
            type: 'Домашнее задание',
            title: 'Уч стр 51 текст читать выразительно, уметь переводить и повторить лексику',
            weight: 1,
            completed: false,
          },
        ],
      },
      {
        id: 104,
        number: 4,
        startTime: '09:50',
        endTime: '10:30',
        subject: 'Алгебра',
        teacher: 'Смирнова Е. В.',
        room: '214',
        assignments: [
          {
            id: 5004,
            type: 'Домашнее задание',
            title: 'подготовка к контрольной работе',
            weight: 2,
            mark: 5,
            completed: true,
          },
        ],
      },
      {
        id: 105,
        number: 5,
        startTime: '10:45',
        endTime: '11:25',
        subject: 'География',
        teacher: 'Соколова М. Н.',
        room: '201',
        assignments: [
          {
            id: 5005,
            type: 'Домашнее задание',
            title: 'стр. 58-61, подготовиться к тесту',
            weight: 1,
            completed: false,
          },
        ],
      },
      {
        id: 106,
        number: 8,
        startTime: '12:45',
        endTime: '13:25',
        subject: 'Труд (технология)',
        teacher: 'Кузнецов В. П.',
        room: 'Кабинет не указан',
        assignments: [
          {
            id: 5006,
            type: 'Практикум',
            title: 'Проектная работа по модулю прототипирования',
            weight: 1,
            completed: false,
          },
        ],
      },
    ],
  },
  {
    isoDate: '2026-11-30',
    weekdayName: 'Понедельник',
    shortDate: '30 нояб.',
    fullLabel: '30 ноября',
    lessonCount: 9,
    timeSpan: '08:00 - 14:15',
    weekMarks: [5, 5, 3, 5],
    lessons: [
      {
        id: 201,
        number: 1,
        startTime: '08:00',
        endTime: '08:40',
        subject: 'Алгебра',
        teacher: 'Смирнова Е. В.',
        room: '214',
        assignments: [
          {
            id: 5010,
            type: 'Самостоятельная работа',
            title: 'Неравенства второй степени, №312–316',
            weight: 2,
            mark: 5,
            completed: true,
          },
        ],
      },
      {
        id: 202,
        number: 2,
        startTime: '08:55',
        endTime: '09:35',
        subject: 'Биология',
        teacher: 'Громова Т. В.',
        room: '218',
        assignments: [
          {
            id: 5011,
            type: 'Тест',
            title: 'Строение клетки (§14)',
            weight: 1,
            mark: 5,
            completed: true,
          },
        ],
      },
      {
        id: 203,
        number: 3,
        startTime: '09:50',
        endTime: '10:30',
        subject: 'Иностранный (английский) язык',
        teacher: 'Романова К. Л.',
        room: '431',
        assignments: [
          {
            id: 5012,
            type: 'Словарный диктант',
            title: 'Module 4 Vocabulary',
            weight: 1,
            mark: 3,
            dutyMark: true,
            completed: false,
          },
        ],
      },
      {
        id: 204,
        number: 4,
        startTime: '10:45',
        endTime: '11:25',
        subject: 'Информатика',
        teacher: 'Орлов А. С.',
        room: '112',
        assignments: [
          {
            id: 5013,
            type: 'Практическая работа',
            title: 'Введение в SwiftUI и типы данных',
            weight: 2,
            mark: 5,
            completed: true,
          },
        ],
      },
    ],
  },
  {
    isoDate: '2026-12-01',
    weekdayName: 'Вторник',
    shortDate: '1 дек.',
    fullLabel: '1 декабря',
    lessonCount: 7,
    timeSpan: '08:00 - 14:15',
    weekMarks: [3, 5, 3],
    lessons: [
      {
        id: 301,
        number: 1,
        startTime: '08:00',
        endTime: '08:40',
        subject: 'Геометрия',
        teacher: 'Смирнова Е. В.',
        room: '214',
        assignments: [
          {
            id: 5020,
            type: 'Устный опрос',
            title: 'Теорема косинусов',
            weight: 1,
            mark: 3,
            completed: true,
          },
        ],
      },
      {
        id: 302,
        number: 2,
        startTime: '08:55',
        endTime: '09:35',
        subject: 'Литература',
        teacher: 'Волкова Н. И.',
        room: '341',
        assignments: [
          {
            id: 5021,
            type: 'Сочинение',
            title: 'Анализ лирики XIX века',
            weight: 2,
            mark: 5,
            completed: true,
          },
        ],
      },
    ],
  },
  {
    isoDate: '2026-12-02',
    weekdayName: 'Среда',
    shortDate: '2 дек.',
    fullLabel: '2 декабря',
    lessonCount: 7,
    timeSpan: '08:00 - 14:15',
    weekMarks: [4, 5, 4],
    lessons: [
      {
        id: 401,
        number: 1,
        startTime: '08:00',
        endTime: '08:40',
        subject: 'Вероятность и статистика',
        teacher: 'Смирнова Е. В.',
        room: '214',
        assignments: [
          {
            id: 5030,
            type: 'Практикум',
            title: 'Комбинаторика и дерево вероятностей',
            weight: 1,
            mark: 4,
            completed: true,
          },
        ],
      },
      {
        id: 402,
        number: 2,
        startTime: '08:55',
        endTime: '09:35',
        subject: 'География',
        teacher: 'Соколова М. Н.',
        room: '201',
        assignments: [
          {
            id: 5031,
            type: 'Карта',
            title: 'Экономические районы',
            weight: 1,
            mark: 4,
            completed: true,
          },
        ],
      },
    ],
  },
  {
    isoDate: '2026-12-03',
    weekdayName: 'Четверг',
    shortDate: '3 дек.',
    fullLabel: '3 декабря',
    lessonCount: 7,
    timeSpan: '08:00 - 13:25',
    weekMarks: [4, 5],
    lessons: [
      {
        id: 501,
        number: 1,
        startTime: '08:00',
        endTime: '08:40',
        subject: 'Алгебра',
        teacher: 'Смирнова Е. В.',
        room: '214',
        assignments: [
          {
            id: 5040,
            type: 'Домашнее задание',
            title: 'Разобрать типовые задачи №14–18',
            weight: 1,
            mark: 4,
            completed: true,
          },
        ],
      },
    ],
  },
];

export const TERM_RESULTS: Record<1 | 2 | 3, TermSubjectGrade[]> = {
  1: [
    { subject: 'Алгебра', marks: [{ value: 4, weight: 1 }, { value: 5, weight: 2 }], average: 4.67 },
    { subject: 'Биология', marks: [{ value: 5, weight: 1 }, { value: 5, weight: 1 }], average: 5.0 },
    { subject: 'География', marks: [{ value: 4, weight: 1 }], average: 4.0 },
    { subject: 'Информатика', marks: [{ value: 5, weight: 2 }], average: 5.0 },
  ],
  2: [
    { subject: 'Алгебра', marks: [{ value: 5, weight: 1 }, { value: 4, weight: 2 }], average: 4.33 },
    { subject: 'Биология', marks: [{ value: 5, weight: 1 }, { value: 5, weight: 1 }], average: 5.0 },
    { subject: 'Вероятность и статистика', marks: [{ value: 4, weight: 1 }], average: 4.0 },
    { subject: 'География', marks: [{ value: 4, weight: 1 }], average: 4.0 },
    { subject: 'Геометрия', marks: [{ value: 5, weight: 1 }, { value: 4, weight: 2 }], average: 4.33 },
    { subject: 'Иностранный (английский) язык', marks: [{ value: 4, weight: 2 }, { value: 3, weight: 1 }], average: 3.67 },
    { subject: 'Информатика', marks: [{ value: 5, weight: 2 }, { value: 5, weight: 1 }], average: 5.0 },
    { subject: 'Литература', marks: [{ value: 5, weight: 2 }], average: 5.0 },
  ],
  3: [
    { subject: 'Алгебра', marks: [{ value: 5, weight: 1 }], average: 5.0 },
    { subject: 'Информатика', marks: [{ value: 5, weight: 1 }], average: 5.0 },
  ],
};

export const INITIAL_ANNOUNCEMENTS: NetSchoolAnnouncementItem[] = [
  {
    id: 1,
    title: 'Региональный этап олимпиады по информатике (Ульяновск)',
    body: 'Просим участников 9–11 классов подтвердить участие до четверга в кабинете 112. Списки и регламент прикреплены.',
    author: 'Орлов А. С.',
    date: '04.12.2026',
    attachment: 'Регламент_олимпиады_cit73.pdf',
  },
  {
    id: 2,
    title: 'Окончание 2 триместра в Сетевом Городе',
    body: 'Итоговые оценки за 2 триместр в sgo.cit73.ru выставляются до 24 декабря. Все долги необходимо закрыть заранее.',
    author: 'Администрация школы',
    date: '02.12.2026',
  },
];

export const PUSH_PRESETS: PushPreset[] = [
  {
    id: 'grade-algebra',
    label: 'Новая оценка 5 (Алгебра ×2)',
    category: 'NETSCHOOL_GRADE',
    title: 'Алгебра: новая оценка 5',
    subtitle: 'sgo.cit73.ru · Вес оценки ×2',
    body: 'Контрольная работа проверена учителем Смирновой Е. В.',
    subject: 'Алгебра',
    mark: 5,
    weight: 2,
    lessonId: 104,
  },
  {
    id: 'homework-informatics',
    label: 'Новое ДЗ по Информатике',
    category: 'NETSCHOOL_HOMEWORK',
    title: 'Домашнее задание · Информатика',
    subtitle: 'Кабинет 112 · Завтра 08:55',
    body: 'ЯУ: Загрузить проект SwiftUI на проверку в Сетевой Город.',
    subject: 'Информатика',
    lessonId: 102,
  },
  {
    id: 'schedule-room',
    label: 'Назначен кабинет (Труд)',
    category: 'NETSCHOOL_SCHEDULE',
    title: 'Обновление расписания',
    subtitle: '8 урок · Труд (технология)',
    body: 'Назначен кабинет 118 вместо «Кабинет не указан».',
    subject: 'Труд (технология)',
    room: '118',
    lessonId: 106,
  },
];
