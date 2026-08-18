export type ViewId =
  | 'today'
  | 'timetable'
  | 'marks'
  | 'homeworks'
  | 'messages'
  | 'absence'
  | 'events'
  | 'payments'
  | 'settings'

export interface PublicSession {
  username: string
  schoolUrl: string
}

export interface SavedAccount {
  username: string
  schoolUrl: string
}

export interface City {
  name: string
  schoolCount: number
}

export interface School {
  id: string
  name: string
  schoolUrl: string
}

export interface LookupItem {
  Id: string
  Abbrev: string
  Name: string
}

export interface Hour {
  Id: number
  Caption: string
  BeginTime: string
  EndTime: string
}

export interface LessonChange {
  ChangeSubject: string | null
  Day: string
  Hours: string
  ChangeType: 'Canceled' | 'Added' | 'Removed' | 'RoomChanged' | 'Substitution' | string
  Description: string
  Time: string
  TypeAbbrev: string | null
  TypeName: string | null
}

export interface Atom {
  HourId: number
  GroupIds: string[]
  SubjectId: string | null
  TeacherId: string | null
  RoomId: string | null
  CycleIds: string[]
  Change: LessonChange | null
  HomeworkIds: string[]
  Theme: string | null
}

export interface Day {
  Atoms: Atom[]
  DayOfWeek: number
  Date: string
  DayDescription: string
  DayType: 'WorkDay' | 'Weekend' | 'Celebration' | 'Holiday' | 'DirectorDay' | 'Undefined' | string
}

export interface TimetableData {
  Hours: Hour[]
  Days: Day[]
  Subjects: LookupItem[]
  Teachers: LookupItem[]
  Rooms: LookupItem[]
  Groups: LookupItem[]
  Classes: LookupItem[]
}

export interface Mark {
  Id: string
  MarkDate: string
  EditDate: string
  Caption: string
  Theme: string
  MarkText: string
  TeacherId: string
  Type: string
  TypeNote: string
  Weight: number | null
  SubjectId: string
  IsNew: boolean
  IsPoints: boolean
  CalculatedMarkText: string
  ClassRankText: string | null
  PointsText: string
  MaxPoints: number
  ConfirmedWhen?: string
  ConfirmedBy?: string
  MarkConfirmationState?: string
}

export interface SubjectMarks {
  Marks: Mark[]
  Subject: LookupItem
  AverageText: string
  TemporaryMark: string
  SubjectNote: string
  TemporaryMarkNote: string
  PointsOnly: boolean
  MarkPredictionEnabled: boolean
}

export interface MarksData {
  Subjects: SubjectMarks[]
}

export interface FinalMark {
  MarkDate: string
  EditDate: string
  MarkText: string
  SubjectId: string
  Id: string
}

export interface CertificateTerm {
  FinalMarks: FinalMark[]
  Subjects: LookupItem[]
  GradeName: string
  Grade: number
  YearInSchool: number
  SchoolYear: string
  Semester: string
  SemesterName: string
  Repeated: boolean
  Closed: boolean
  AchievementText: string
  MarksAverage: number
  AbsentHours: number
  NotExcusedHours: number
  CertificateDate: string
}

export interface FinalMarksData {
  CertificateTerms: CertificateTerm[]
}

export interface HomeworkAttachment {
  Id: string
  Name: string
  Type: string
  Size: number
}

export interface Homework {
  ID: string
  DateStart: string
  DateEnd: string
  Content: string
  Notice: string
  Done?: boolean
  Closed: boolean
  Electronic: boolean
  Hour: number
  Subject: LookupItem
  Teacher: LookupItem
  Attachments: HomeworkAttachment[]
  Finished?: boolean
}

export interface HomeworksData {
  Homeworks: Homework[]
}

export interface DailyAbsence {
  Date: string
  Unsolved: number
  Ok: number
  Missed: number
  Late: number
  Soon: number
  School: number
  DistanceTeaching: number
}

export interface SubjectAbsence {
  SubjectName: string
  LessonsCount: number
  Base: number
  Late: number
  Soon: number
  School: number
  DistanceTeaching: number
}

export interface AbsenceData {
  PercentageThreshold: number
  Absences: DailyAbsence[]
  AbsencesPerSubject: SubjectAbsence[]
}

export interface EventTime {
  WholeDay: boolean
  StartTime: string
  EndTime: string
}

export interface SchoolEvent {
  Id: string
  Title: string
  Description: string
  Times: EventTime[]
  EventType: LookupItem
  Classes: LookupItem[]
  Teachers: LookupItem[]
  Rooms: LookupItem[]
  Students: LookupItem[]
  Note: string | null
}

export interface EventsData {
  Events: SchoolEvent[]
}

export interface MessageSender {
  Id: string
  Type: string
  Name: string
}

export interface Message {
  Id: string
  Title: string
  Text: string
  SentDate: string
  Sender: MessageSender
  Attachments: HomeworkAttachment[]
  Read: boolean
  Type: string
  Hidden: boolean
  CanAnswer: boolean
  CanConfirm: boolean
  Confirmed: boolean
}

export interface MessagesData {
  Messages: Message[]
}

export interface UnreadCounts {
  received: number
  noticeboard: number
  total: number
}

export interface PaymentsSummary {
  StudentNameWithClass: string
  Balance: number
  Spent: number
}

export interface PaymentItem {
  Description: string
  Date: string
  Amount: number
}

export interface MonthlyData {
  Date: string
  MonthlyBalance: number
  Items: PaymentItem[]
}

export interface PaymentsList {
  MonthlyData: MonthlyData[]
}

export interface PaymentsInfo {
  Instructions: string
  BankAccount: string
  VariableSymbol: number
  SpecificSymbol: number
  Amount: number
  Message: string
}

export interface Commissioner {
  Id: string
  Name: string
  Mobile: string
  Phone: string
  Email: string
  Web: string
  DataBox: string
}

export interface UserClass {
  Id: string
  Abbrev: string
  Name: string
}

export interface EnabledModule {
  Module: string
  Rights: string[]
}

export interface SemesterInfo {
  SemesterId: string
  From: string
  To: string
}

export interface UserInfo {
  UserUID: string
  FullName: string
  UserType: string
  UserTypeText: string
  Class: UserClass | null
  SchoolOrganizationName: string
  SchoolType?: string | null
  StudyYear: number
  EnabledModules: EnabledModule[]
  SettingModules?: {
    Common?: {
      ActualSemester?: SemesterInfo
    }
  }
  CampaignCategoryCode?: string
}

export interface WebModule {
  IconId: string | null
  Url: string
  Name: string
}

export interface WebModulesData {
  WebModules: WebModule[]
  Dashboard?: WebModule
}

export interface SubjectInfo {
  SubjectID: string
  SubjectName: string
  SubjectAbbrev: string
  TeacherID: string
  TeacherName: string
  TeacherAbbrev: string
  TeacherEmail: string
}
