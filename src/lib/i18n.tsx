import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Lightweight internationalisation.
 * The app ships English and Turkish; the first launch follows the device
 * language and the user can switch manually in Settings (persisted).
 */

export type Language = 'en' | 'tr';

/** Best guess of the device language ('tr' devices get Turkish). */
function deviceLanguage(): Language {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    return locale.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  } catch {
    return 'en';
  }
}

interface LanguageState {
  language: Language;
  setLanguage: (language: Language) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: deviceLanguage(),
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'coachflow-language',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

const en = {
  // Shared
  'common.cancel': 'Cancel',
  'common.remove': 'Remove',
  'common.settings': 'Settings',
  'common.loading': 'Loading…',
  'common.tryAgain': 'Please try again.',
  'common.couldNotSave': 'Could not save',

  // Tab bar
  'tabs.dashboard': 'Dashboard',
  'tabs.calendar': 'Calendar',
  'tabs.students': 'Students',
  'tabs.profile': 'Profile',

  // Auth
  'auth.tagline': 'Manage your lessons, students and schedule.',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.passwordPlaceholder': 'At least 6 characters',
  'auth.logIn': 'Log in',
  'auth.loginFailed': 'Login failed',
  'auth.noAccount': 'No account yet? ',
  'auth.signUp': 'Sign up',
  'auth.createAccount': 'Create account',
  'auth.joinTagline': 'Join CoachFlow as a coach or a student.',
  'auth.fullName': 'Full name',
  'auth.roleCoach': 'Coach',
  'auth.roleStudent': 'Student',
  'auth.checkInbox': 'Check your inbox',
  'auth.checkInboxBody': 'We sent you a confirmation email. Confirm it, then log in.',
  'auth.signUpFailed': 'Sign up failed',
  'auth.alreadyHaveAccount': 'Already have an account? ',
  'auth.emailInvalid': 'Enter a valid email address',
  'auth.passwordMin': 'Password must be at least 6 characters',
  'auth.fullNameMin': 'Enter your full name',

  // Dashboard
  'dashboard.welcomeBack': 'Welcome back',
  'dashboard.pendingRequests': 'Pending requests',
  'dashboard.myPendingRequests': 'My pending requests',
  'dashboard.notifications': 'Notifications',
  'dashboard.tapToMarkRead': 'Tap to mark as read',
  'dashboard.group.today': 'Today',
  'dashboard.group.thisWeek': 'This week',
  'dashboard.group.older': 'Older',
  'dashboard.next7Days': 'Next 7 days',
  'dashboard.thisMonthCalendar': 'Monthly calendar',
  'dashboard.noUpcoming': 'No confirmed lessons in the next 7 days.',

  // Calendar
  'calendar.prev': '← Prev',
  'calendar.next': 'Next →',
  'calendar.addOpenSlot': 'Add open slot',

  // Lesson swap (coach)
  'swap.enterSwap': 'Swap two lessons',
  'swap.exitSwap': 'Exit swap mode',
  'swap.hint': 'Tap two confirmed lessons with different students to swap their times. Both students get notified.',
  'swap.confirmTitle': 'Swap lessons',
  'swap.confirmBody': 'The two students will trade lesson times and both will be notified. Continue?',
  'swap.doneTitle': 'Lessons swapped',
  'swap.doneBody': 'Both students have been notified of their new times.',
  'swap.couldNotSwap': 'Could not swap',
  'swap.noStudent': 'No student',
  'calendar.notOnRoster':
    "You are not on any coach's student list yet. Ask your coach to add you with the email you signed up with.",
  'calendar.noLessonsWeek': 'No lessons this week.',
  'calendar.noLessonsWeekCoach': 'No lessons this week — publish an open slot above.',
  'calendar.weekView': 'Week',
  'calendar.monthView': 'Month',

  'day.noSlots': 'No slots on this day.',
  'day.open': 'Open',
  'day.closed': 'Closed',
  'day.openSlot': 'Open slot',

  'workingHours.title': 'Working hours',
  'workingHours.hint':
    'The monthly calendar day view shows these hours — open a free hour with one tap.',
  'workingHours.start': 'Start',
  'workingHours.end': 'End',

  // Lesson statuses
  'status.available': 'Available',
  'status.requested': 'Requested',
  'status.confirmed': 'Confirmed',
  'status.completed': 'Completed',
  'status.cancelled': 'Cancelled',

  // Lesson card actions
  'lesson.requestSlot': 'Request this slot',
  'lesson.removeSlot': 'Remove slot',
  'lesson.cancelLesson': 'Cancel lesson',
  'lesson.proposeNewTime': 'Propose new time',
  'lesson.withdrawRequest': 'Withdraw request',
  'lesson.newTimeProposed': 'New time proposed: {time}',
  'lesson.waitingOther': 'Waiting for the other person to accept or decline.',
  'lesson.accept': 'Accept',
  'lesson.decline': 'Decline',
  'lesson.requestSent': 'Request sent',
  'lesson.requestSentBody': 'Your coach will confirm or decline it.',
  'lesson.couldNotRequest': 'Could not request',
  'lesson.couldNotRespond': 'Could not respond',
  'lesson.couldNotCancel': 'Could not cancel',
  'lesson.couldNotRemove': 'Could not remove',
  'lesson.couldNotWithdraw': 'Could not withdraw',
  'lesson.cancelConfirmTitle': 'Cancel lesson',
  'lesson.cancelConfirmBody': 'The slot will reopen and other students will be notified.',
  'lesson.removeConfirmTitle': 'Remove slot',
  'lesson.removeConfirmBody': 'Delete this open slot from your calendar?',
  'lesson.withdrawConfirmTitle': 'Withdraw request',
  'lesson.withdrawConfirmBody': 'The slot reopens and your coach is notified.',
  'lesson.approve': 'Approve',
  'lesson.aStudent': 'A student',
  'lesson.couldNotUpdateRequest': 'Could not update request',
  'lesson.requestedAt': 'Requested: {time}',
  'lesson.assignStudent': 'Assign student',
  'lesson.assignPick': 'Pick a student for this slot:',
  'lesson.assignConfirmTitle': 'Book lesson',
  'lesson.assignConfirmBody': 'Book this slot for {name}? The lesson is confirmed immediately.',
  'lesson.couldNotAssign': 'Could not book',
  'lesson.noStudentsToAssign': 'No active students on your list yet.',

  // Add slot form
  'slot.newOpenSlot': 'New open slot',
  'slot.date': 'Date',
  'slot.startTime': 'Start time',
  'slot.duration': 'Duration (minutes)',
  'slot.locationOptional': 'Location (optional)',
  'slot.repeatWeeks': 'Repeat weekly for (weeks)',
  'slot.publish': 'Publish slot',
  'slot.invalidDate': 'Invalid date',
  'slot.invalidDateBody': 'Please check the date and time.',
  'slot.couldNotCreate': 'Could not create slot',
  'slot.dateFormat': 'Use the format YYYY-MM-DD, e.g. 2026-07-15',
  'slot.timeFormat': 'Use the format HH:MM, e.g. 14:00',
  'slot.minDuration': 'At least 15 minutes',
  'slot.tooLong': 'Too long',
  'slot.minWeeks': 'At least 1 week',
  'slot.maxWeeks': 'At most 12 weeks',

  // Reschedule form
  'reschedule.title': 'Propose a new time',
  'reschedule.newDate': 'New date',
  'reschedule.newStartTime': 'New start time',
  'reschedule.send': 'Send proposal',
  'reschedule.sent': 'Proposal sent',
  'reschedule.sentBody': 'The other person will accept or decline the new time.',
  'reschedule.couldNotPropose': 'Could not propose',

  // Weekly summary
  'week.thisWeek': 'This week',
  'week.confirmedOne': '1 confirmed lesson',
  'week.confirmedMany': '{count} confirmed lessons',
  'week.none': 'No confirmed lessons this week yet.',

  // Coach stats
  'stats.thisMonth': 'This month',
  'stats.packageSales': 'Package sales',
  'stats.soldOne': '1 package sold this month',
  'stats.soldMany': '{count} packages sold this month',
  'stats.lessonsCompleted': 'Lessons completed',
  'stats.renewalsNeeded': 'Renewals needed',
  'stats.renewalsBody': '{names} used up all their lesson credits — time to sell a new package.',
  'stats.pendingPayments': 'Pending payments',
  'stats.lessonsWord': 'lessons',
  'stats.unknownStudent': 'Unknown student',
  'stats.earningsHistory': 'Earnings history',
  'stats.pkgOne': '1 package',
  'stats.pkgMany': '{count} packages',
  'stats.exportCsv': 'Export CSV',
  'stats.couldNotExport': 'Could not export',

  // Progress log
  'progress.title': 'Progress log',
  'progress.empty': 'No lesson notes yet — notes written after lessons will show up here as a progress diary.',

  // Student progress stats
  'studentProgress.title': 'My progress',
  'studentProgress.lessonsDone': 'Lessons completed',
  'studentProgress.weekStreak': 'Week streak',
  'studentProgress.lessonsLeft': 'Lessons left',
  'studentProgress.totalHours': 'Hours trained',
  'studentProgress.streakPraise': "{count} weeks in a row — keep it up! 🔥",

  // Focus / topic distribution
  'focus.title': 'What you worked on',
  'focus.hint': 'Share of lessons that covered each topic — spot what needs more time.',
  'focus.lessonOne': '1 lesson',
  'focus.lessonMany': '{count} lessons',

  // Onboarding
  'onboarding.skip': 'Skip',
  'onboarding.next': 'Next',
  'onboarding.getStarted': 'Get started',
  'onboarding.slide1Title': 'Lessons in one place',
  'onboarding.slide1Body': 'See open slots on the calendar, request a lesson in one tap, and reschedule without back-and-forth messages.',
  'onboarding.slide2Title': 'Never miss a spot',
  'onboarding.slide2Body': 'Get notified the moment your coach opens an hour you care about, and follow every booking update live.',
  'onboarding.slide3Title': 'Watch yourself improve',
  'onboarding.slide3Body': 'Lesson notes from your coach build a progress diary, and your streak keeps you motivated.',

  // Students / roster
  'students.myCoaches': 'My coaches',
  'students.noCoach': 'No coach yet. Ask your coach to add you with the email you signed up with.',
  'students.newStudent': 'New student',
  'students.name': 'Name',
  'students.emailLinks': 'Email (links their app account)',
  'students.phoneOptional': 'Phone (optional)',
  'students.addStudent': 'Add student',
  'students.linked': 'Linked to app account',
  'students.invited': 'Invited: {email}',
  'students.notUsingApp': 'Not using the app yet',
  'students.tapForPackages': 'Tap for packages & history',
  'students.removeConfirmTitle': 'Remove student',
  'students.removeConfirmBody': 'Remove {name} from your list?',
  'students.couldNotAdd': 'Could not add student',
  'students.couldNotRemove': 'Could not remove',
  'students.archive': 'Archive',
  'students.unarchive': 'Restore',
  'students.archivedStudents': 'Archived students',
  'students.archivedLabel': 'Archived',
  'students.archiveConfirmTitle': 'Archive student',
  'students.archiveConfirmBody':
    '{name} is hidden from your active list but their lessons and packages are kept. You can restore them anytime.',
  'students.couldNotArchive': 'Could not update',
  'students.noStudents':
    'No students yet. Add your first student — if you enter the email they use in the app, their account links automatically.',
  'students.nameMin': "Enter the student's name",
  'students.myPackages': 'My packages',
  'students.lessonsLeft': '{left} of {total} lessons left',
  'students.paid': 'Paid',
  'students.paymentPending': 'Payment pending',
  'students.noPackages': 'No packages yet. Your coach can add one for you.',
  'students.pastLessons': 'Past lessons',
  'students.coachNote': "Coach's note: {note}",
  'students.noCompleted': 'No completed lessons yet.',
  'students.inviteCode': 'Invite code: {code}',
  'students.shareCode': 'Share',
  'students.inviteShareMessage':
    'Join me on CoachFlow! Sign up and enter this invite code to link to my roster: {code}',
  'students.codeCopied': 'Copied to clipboard',
  'students.linkCoachTitle': 'Link to a coach',
  'students.linkCoachBody':
    'Got an invite code from your coach? Enter it here to join their roster instantly.',
  'students.inviteCodeLabel': 'Invite code',
  'students.linkCoach': 'Link to coach',
  'students.linkedSuccess': 'Linked!',
  'students.linkedSuccessBody': "You're now on your coach's roster.",
  'students.couldNotLink': 'Could not link',

  // Student detail (coach)
  'studentDetail.student': 'Student',
  'studentDetail.packages': 'Packages',
  'studentDetail.newPackage': 'New package',
  'studentDetail.numberOfLessons': 'Number of lessons',
  'studentDetail.totalPrice': 'Total price in TRY (optional)',
  'studentDetail.addPackage': 'Add package',
  'studentDetail.noPackagesSell': "No packages yet. Sell a package to track this student's lesson credits.",
  'studentDetail.markPaid': 'Mark as paid',
  'studentDetail.markUnpaid': 'Mark as unpaid',
  'studentDetail.lessonHistory': 'Lesson history',
  'studentDetail.lessonNote': 'Lesson note (visible to the student)',
  'studentDetail.notePlaceholder': 'What did you work on?',
  'studentDetail.lessonFocus': 'Topics worked on (optional, comma-separated)',
  'studentDetail.focusPlaceholder': 'forehand, backhand, serve',
  'studentDetail.saveNote': 'Save note',
  'studentDetail.editNote': 'Edit note',
  'studentDetail.addNote': 'Add note',
  'studentDetail.couldNotSaveNote': 'Could not save note',
  'studentDetail.couldNotAddPackage': 'Could not add package',
  'studentDetail.atLeastOneLesson': 'At least 1 lesson',
  'studentDetail.enterNumber': 'Enter a number',

  // Profile
  'profile.edit': 'Edit profile',
  'profile.yourName': 'Your name',
  'profile.whatCoach': 'What do you coach?',
  'profile.save': 'Save profile',
  'profile.saved': 'Profile saved',
  'profile.savedBody': 'Your changes are live.',
  'profile.nameMin': 'Enter your name',
  'profile.activeStudents': 'Active students',
  'profile.lessonsThisMonth': 'Lessons this month',

  // Settings
  'settings.slotAlerts': 'Slot alerts',
  'settings.slotAlertsBody':
    'Only get "a slot opened up" alerts for times you can attend. No entries = get every alert.',
  'settings.from': 'From',
  'settings.until': 'Until',
  'settings.addAlertWindow': 'Add alert window',
  'settings.pickDay': 'Pick at least one day',
  'settings.pickDayBody': 'Tap the days you want alerts for.',
  'settings.timeFormat': 'Use the format HH:MM, e.g. 17:00',
  'settings.endAfterStart': 'End time must be after start time',
  'settings.logOut': 'Log out',
  'settings.signOutFailed': 'Sign out failed',
  'settings.language': 'Language',
  'settings.pushNotifications': 'Push notifications',
  'settings.pushNotificationsBody': 'Get alerts on your device when a slot opens up or your lesson is confirmed.',
  'settings.pushEnabled': 'Enabled',
  'settings.pushDisabled': 'Disabled',
  'settings.pushEnableFailed': 'Could not enable push notifications',
  'settings.theme': 'Theme',
  'settings.themeSystem': 'System',
  'settings.themeLight': 'Light',
  'settings.themeDark': 'Dark',
  'reminders.title': 'Upcoming lesson',
  'reminders.body': 'Your lesson starts at {time}.',
  'availability.title': 'Weekly availability',
  'availability.body': 'Define your recurring weekly slots once, then generate 4 weeks of slots in one tap.',
  'availability.addTemplate': 'Add template',
  'availability.generate4Weeks': 'Generate 4 weeks of slots',
  'availability.generated': 'Slots generated',
  'availability.generatedBody': '{count} slots created for the next 4 weeks.',
  'availability.couldNotGenerate': 'Could not generate slots',
  'profile.changePhoto': 'Change photo',
  'profile.photoUploadFailed': 'Could not upload photo',
  'common.somethingWentWrong': 'Something went wrong',
  'common.retry': 'Try again',
};

type TranslationKey = keyof typeof en;

const tr: Record<TranslationKey, string> = {
  'common.cancel': 'İptal',
  'common.remove': 'Kaldır',
  'common.settings': 'Ayarlar',
  'common.loading': 'Yükleniyor…',
  'common.tryAgain': 'Lütfen tekrar deneyin.',
  'common.couldNotSave': 'Kaydedilemedi',

  'tabs.dashboard': 'Panel',
  'tabs.calendar': 'Takvim',
  'tabs.students': 'Öğrenciler',
  'tabs.profile': 'Profil',

  'auth.tagline': 'Derslerini, öğrencilerini ve programını yönet.',
  'auth.email': 'E-posta',
  'auth.password': 'Şifre',
  'auth.passwordPlaceholder': 'En az 6 karakter',
  'auth.logIn': 'Giriş yap',
  'auth.loginFailed': 'Giriş başarısız',
  'auth.noAccount': 'Hesabın yok mu? ',
  'auth.signUp': 'Kayıt ol',
  'auth.createAccount': 'Hesap oluştur',
  'auth.joinTagline': "CoachFlow'a koç veya öğrenci olarak katıl.",
  'auth.fullName': 'Ad soyad',
  'auth.roleCoach': 'Koç',
  'auth.roleStudent': 'Öğrenci',
  'auth.checkInbox': 'E-postanı kontrol et',
  'auth.checkInboxBody': 'Sana bir onay e-postası gönderdik. Onayla, sonra giriş yap.',
  'auth.signUpFailed': 'Kayıt başarısız',
  'auth.alreadyHaveAccount': 'Zaten hesabın var mı? ',
  'auth.emailInvalid': 'Geçerli bir e-posta adresi gir',
  'auth.passwordMin': 'Şifre en az 6 karakter olmalı',
  'auth.fullNameMin': 'Adını ve soyadını gir',

  'dashboard.welcomeBack': 'Tekrar hoş geldin',
  'dashboard.pendingRequests': 'Bekleyen istekler',
  'dashboard.myPendingRequests': 'Bekleyen isteklerim',
  'dashboard.notifications': 'Bildirimler',
  'dashboard.tapToMarkRead': 'Okundu saymak için dokun',
  'dashboard.group.today': 'Bugün',
  'dashboard.group.thisWeek': 'Bu hafta',
  'dashboard.group.older': 'Daha eski',
  'dashboard.next7Days': 'Önümüzdeki 7 gün',
  'dashboard.thisMonthCalendar': 'Aylık takvim',
  'dashboard.noUpcoming': 'Önümüzdeki 7 günde onaylanmış ders yok.',

  'calendar.prev': '← Önceki',
  'calendar.next': 'Sonraki →',
  'calendar.addOpenSlot': 'Boş saat ekle',

  'swap.enterSwap': 'İki dersi takas et',
  'swap.exitSwap': 'Takas modundan çık',
  'swap.hint': 'Farklı öğrencilere ait iki onaylı derse dokun, saatleri takas edilsin. İki öğrenciye de bildirim gider.',
  'swap.confirmTitle': 'Dersleri takas et',
  'swap.confirmBody': 'İki öğrencinin ders saatleri karşılıklı değişecek ve ikisine de bildirim gidecek. Devam edilsin mi?',
  'swap.doneTitle': 'Dersler takas edildi',
  'swap.doneBody': 'İki öğrenciye de yeni saatleri bildirildi.',
  'swap.couldNotSwap': 'Takas yapılamadı',
  'swap.noStudent': 'Öğrenci yok',
  'calendar.notOnRoster':
    'Henüz hiçbir koçun öğrenci listesinde değilsin. Koçundan, kayıt olduğun e-postayla seni eklemesini iste.',
  'calendar.noLessonsWeek': 'Bu hafta ders yok.',
  'calendar.noLessonsWeekCoach': 'Bu hafta ders yok — yukarıdan boş saat yayınla.',
  'calendar.weekView': 'Hafta',
  'calendar.monthView': 'Ay',

  'day.noSlots': 'Bu günde saat yok.',
  'day.open': 'Boş',
  'day.closed': 'Kapalı',
  'day.openSlot': 'Saati aç',

  'workingHours.title': 'Mesai saatleri',
  'workingHours.hint':
    'Aylık takvimin gün görünümü bu saatleri gösterir — boş bir saati tek dokunuşla açabilirsin.',
  'workingHours.start': 'Başlangıç',
  'workingHours.end': 'Bitiş',

  'status.available': 'Boş',
  'status.requested': 'İstek var',
  'status.confirmed': 'Onaylandı',
  'status.completed': 'Tamamlandı',
  'status.cancelled': 'İptal edildi',

  'lesson.requestSlot': 'Bu saati iste',
  'lesson.removeSlot': 'Saati kaldır',
  'lesson.cancelLesson': 'Dersi iptal et',
  'lesson.proposeNewTime': 'Yeni saat öner',
  'lesson.withdrawRequest': 'İsteği geri çek',
  'lesson.newTimeProposed': 'Yeni saat önerildi: {time}',
  'lesson.waitingOther': 'Karşı tarafın kabul veya reddetmesi bekleniyor.',
  'lesson.accept': 'Kabul et',
  'lesson.decline': 'Reddet',
  'lesson.requestSent': 'İstek gönderildi',
  'lesson.requestSentBody': 'Koçun onaylayacak ya da reddedecek.',
  'lesson.couldNotRequest': 'İstek gönderilemedi',
  'lesson.couldNotRespond': 'Yanıt verilemedi',
  'lesson.couldNotCancel': 'İptal edilemedi',
  'lesson.couldNotRemove': 'Kaldırılamadı',
  'lesson.couldNotWithdraw': 'Geri çekilemedi',
  'lesson.cancelConfirmTitle': 'Dersi iptal et',
  'lesson.cancelConfirmBody': 'Saat yeniden boşalacak ve diğer öğrencilere haber verilecek.',
  'lesson.removeConfirmTitle': 'Saati kaldır',
  'lesson.removeConfirmBody': 'Bu boş saati takviminden silmek istiyor musun?',
  'lesson.withdrawConfirmTitle': 'İsteği geri çek',
  'lesson.withdrawConfirmBody': 'Saat yeniden boşalır ve koçuna haber verilir.',
  'lesson.approve': 'Onayla',
  'lesson.aStudent': 'Bir öğrenci',
  'lesson.couldNotUpdateRequest': 'İstek güncellenemedi',
  'lesson.requestedAt': 'İstek zamanı: {time}',
  'lesson.assignStudent': 'Öğrenci ata',
  'lesson.assignPick': 'Bu saat için bir öğrenci seç:',
  'lesson.assignConfirmTitle': 'Dersi ata',
  'lesson.assignConfirmBody': 'Bu saat {name} için ayrılsın mı? Ders hemen onaylanır.',
  'lesson.couldNotAssign': 'Atanamadı',
  'lesson.noStudentsToAssign': 'Listende henüz aktif öğrenci yok.',

  'slot.newOpenSlot': 'Yeni boş saat',
  'slot.date': 'Tarih',
  'slot.startTime': 'Başlangıç saati',
  'slot.duration': 'Süre (dakika)',
  'slot.locationOptional': 'Konum (isteğe bağlı)',
  'slot.repeatWeeks': 'Haftalık tekrar (hafta)',
  'slot.publish': 'Saati yayınla',
  'slot.invalidDate': 'Geçersiz tarih',
  'slot.invalidDateBody': 'Lütfen tarihi ve saati kontrol et.',
  'slot.couldNotCreate': 'Saat oluşturulamadı',
  'slot.dateFormat': 'YYYY-AA-GG biçimini kullan, örn. 2026-07-15',
  'slot.timeFormat': 'SS:DD biçimini kullan, örn. 14:00',
  'slot.minDuration': 'En az 15 dakika',
  'slot.tooLong': 'Çok uzun',
  'slot.minWeeks': 'En az 1 hafta',
  'slot.maxWeeks': 'En fazla 12 hafta',

  'reschedule.title': 'Yeni saat öner',
  'reschedule.newDate': 'Yeni tarih',
  'reschedule.newStartTime': 'Yeni başlangıç saati',
  'reschedule.send': 'Öneriyi gönder',
  'reschedule.sent': 'Öneri gönderildi',
  'reschedule.sentBody': 'Karşı taraf yeni saati kabul edecek ya da reddedecek.',
  'reschedule.couldNotPropose': 'Öneri gönderilemedi',

  'week.thisWeek': 'Bu hafta',
  'week.confirmedOne': '1 onaylanmış ders',
  'week.confirmedMany': '{count} onaylanmış ders',
  'week.none': 'Bu hafta henüz onaylanmış ders yok.',

  'stats.thisMonth': 'Bu ay',
  'stats.packageSales': 'Paket satışları',
  'stats.soldOne': 'Bu ay 1 paket satıldı',
  'stats.soldMany': 'Bu ay {count} paket satıldı',
  'stats.lessonsCompleted': 'Tamamlanan dersler',
  'stats.renewalsNeeded': 'Yenileme gerekiyor',
  'stats.renewalsBody': '{names} tüm ders haklarını kullandı — yeni paket satma zamanı.',
  'stats.pendingPayments': 'Bekleyen ödemeler',
  'stats.lessonsWord': 'ders',
  'stats.unknownStudent': 'Bilinmeyen öğrenci',
  'stats.earningsHistory': 'Kazanç geçmişi',
  'stats.pkgOne': '1 paket',
  'stats.pkgMany': '{count} paket',
  'stats.exportCsv': "CSV'ye aktar",
  'stats.couldNotExport': 'Dışa aktarılamadı',

  'progress.title': 'Gelişim günlüğü',
  'progress.empty': 'Henüz ders notu yok — ders sonrası yazılan notlar burada gelişim günlüğü olarak görünecek.',

  'studentProgress.title': 'Gelişimim',
  'studentProgress.lessonsDone': 'Tamamlanan ders',
  'studentProgress.weekStreak': 'Haftalık seri',
  'studentProgress.lessonsLeft': 'Kalan ders',
  'studentProgress.totalHours': 'Toplam saat',
  'studentProgress.streakPraise': '{count} haftadır aksatmadın — böyle devam! 🔥',

  'focus.title': 'Neler çalıştın',
  'focus.hint': 'Her konunun derslerdeki payı — neye daha çok zaman lazım hemen görürsün.',
  'focus.lessonOne': '1 ders',
  'focus.lessonMany': '{count} ders',

  'onboarding.skip': 'Geç',
  'onboarding.next': 'İleri',
  'onboarding.getStarted': 'Başla',
  'onboarding.slide1Title': 'Dersler tek yerde',
  'onboarding.slide1Body': 'Takvimde boş saatleri gör, tek dokunuşla ders iste, mesaj trafiği olmadan dersini taşı.',
  'onboarding.slide2Title': 'Boş saati kaçırma',
  'onboarding.slide2Body': 'Koçun istediğin saati açtığı anda bildirim al, tüm ders gelişmelerini anlık takip et.',
  'onboarding.slide3Title': 'Gelişimini izle',
  'onboarding.slide3Body': 'Koçunun ders notları gelişim günlüğüne dönüşür, haftalık serin seni motive eder.',

  'students.myCoaches': 'Koçlarım',
  'students.noCoach': 'Henüz koçun yok. Koçundan, kayıt olduğun e-postayla seni eklemesini iste.',
  'students.newStudent': 'Yeni öğrenci',
  'students.name': 'Ad',
  'students.emailLinks': 'E-posta (uygulama hesabını bağlar)',
  'students.phoneOptional': 'Telefon (isteğe bağlı)',
  'students.addStudent': 'Öğrenci ekle',
  'students.linked': 'Uygulama hesabına bağlı',
  'students.invited': 'Davet edildi: {email}',
  'students.notUsingApp': 'Henüz uygulamayı kullanmıyor',
  'students.tapForPackages': 'Paketler ve geçmiş için dokun',
  'students.removeConfirmTitle': 'Öğrenciyi kaldır',
  'students.removeConfirmBody': '{name} listenden kaldırılsın mı?',
  'students.couldNotAdd': 'Öğrenci eklenemedi',
  'students.couldNotRemove': 'Kaldırılamadı',
  'students.archive': 'Arşivle',
  'students.unarchive': 'Geri al',
  'students.archivedStudents': 'Arşivlenmiş öğrenciler',
  'students.archivedLabel': 'Arşivde',
  'students.archiveConfirmTitle': 'Öğrenciyi arşivle',
  'students.archiveConfirmBody':
    '{name} aktif listenden gizlenir ama dersleri ve paketleri korunur. İstediğin zaman geri alabilirsin.',
  'students.couldNotArchive': 'Güncellenemedi',
  'students.noStudents':
    'Henüz öğrenci yok. İlk öğrencini ekle — uygulamada kullandığı e-postayı girersen hesabı otomatik bağlanır.',
  'students.nameMin': 'Öğrencinin adını gir',
  'students.myPackages': 'Paketlerim',
  'students.lessonsLeft': '{total} dersten {left} ders kaldı',
  'students.paid': 'Ödendi',
  'students.paymentPending': 'Ödeme bekleniyor',
  'students.noPackages': 'Henüz paket yok. Koçun senin için ekleyebilir.',
  'students.pastLessons': 'Geçmiş dersler',
  'students.coachNote': 'Koçun notu: {note}',
  'students.noCompleted': 'Henüz tamamlanmış ders yok.',
  'students.inviteCode': 'Davet kodu: {code}',
  'students.shareCode': 'Paylaş',
  'students.inviteShareMessage':
    "CoachFlow'a katıl! Kayıt ol ve listeme bağlanmak için şu davet kodunu gir: {code}",
  'students.codeCopied': 'Panoya kopyalandı',
  'students.linkCoachTitle': 'Koçuna bağlan',
  'students.linkCoachBody':
    'Koçundan davet kodu aldıysan buraya gir, listesine anında bağlan.',
  'students.inviteCodeLabel': 'Davet kodu',
  'students.linkCoach': 'Koça bağlan',
  'students.linkedSuccess': 'Bağlandı!',
  'students.linkedSuccessBody': 'Artık koçunun öğrenci listesindesin.',
  'students.couldNotLink': 'Bağlanamadı',

  'studentDetail.student': 'Öğrenci',
  'studentDetail.packages': 'Paketler',
  'studentDetail.newPackage': 'Yeni paket',
  'studentDetail.numberOfLessons': 'Ders sayısı',
  'studentDetail.totalPrice': 'Toplam fiyat, TL (isteğe bağlı)',
  'studentDetail.addPackage': 'Paket ekle',
  'studentDetail.noPackagesSell': 'Henüz paket yok. Ders haklarını takip etmek için paket sat.',
  'studentDetail.markPaid': 'Ödendi işaretle',
  'studentDetail.markUnpaid': 'Ödenmedi işaretle',
  'studentDetail.lessonHistory': 'Ders geçmişi',
  'studentDetail.lessonNote': 'Ders notu (öğrenci görür)',
  'studentDetail.notePlaceholder': 'Bugün ne çalıştınız?',
  'studentDetail.lessonFocus': 'Çalışılan konular (isteğe bağlı, virgülle ayır)',
  'studentDetail.focusPlaceholder': 'forehand, backhand, servis',
  'studentDetail.saveNote': 'Notu kaydet',
  'studentDetail.editNote': 'Notu düzenle',
  'studentDetail.addNote': 'Not ekle',
  'studentDetail.couldNotSaveNote': 'Not kaydedilemedi',
  'studentDetail.couldNotAddPackage': 'Paket eklenemedi',
  'studentDetail.atLeastOneLesson': 'En az 1 ders',
  'studentDetail.enterNumber': 'Bir sayı gir',

  'profile.edit': 'Profili düzenle',
  'profile.yourName': 'Adın',
  'profile.whatCoach': 'Hangi branşta koçluk yapıyorsun?',
  'profile.save': 'Profili kaydet',
  'profile.saved': 'Profil kaydedildi',
  'profile.savedBody': 'Değişikliklerin yayında.',
  'profile.nameMin': 'Adını gir',
  'profile.activeStudents': 'Aktif öğrenci',
  'profile.lessonsThisMonth': 'Bu ay ders',

  'settings.slotAlerts': 'Boşalan saat bildirimleri',
  'settings.slotAlertsBody':
    'Sadece gidebileceğin saatler için "saat boşaldı" bildirimi al. Hiç seçim yoksa her bildirim gelir.',
  'settings.from': 'Başlangıç',
  'settings.until': 'Bitiş',
  'settings.addAlertWindow': 'Bildirim aralığı ekle',
  'settings.pickDay': 'En az bir gün seç',
  'settings.pickDayBody': 'Bildirim istediğin günlere dokun.',
  'settings.timeFormat': 'SS:DD biçimini kullan, örn. 17:00',
  'settings.endAfterStart': 'Bitiş saati başlangıçtan sonra olmalı',
  'settings.logOut': 'Çıkış yap',
  'settings.signOutFailed': 'Çıkış başarısız',
  'settings.language': 'Dil',
  'settings.pushNotifications': 'Bildirimler',
  'settings.pushNotificationsBody': 'Saat boşaldığında veya dersin onaylandığında cihazına bildirim al.',
  'settings.pushEnabled': 'Açık',
  'settings.pushDisabled': 'Kapalı',
  'settings.pushEnableFailed': 'Bildirimler etkinleştirilemedi',
  'settings.theme': 'Tema',
  'settings.themeSystem': 'Sistem',
  'settings.themeLight': 'Açık',
  'settings.themeDark': 'Koyu',
  'reminders.title': 'Yaklaşan ders',
  'reminders.body': 'Dersin {time} saatinde başlıyor.',
  'availability.title': 'Haftalık müsaitlik',
  'availability.body': 'Tekrarlayan haftalık saatlerini bir kez tanımla, tek tıkla 4 haftalık slot oluştur.',
  'availability.addTemplate': 'Şablon ekle',
  'availability.generate4Weeks': '4 haftalık slot oluştur',
  'availability.generated': 'Slotlar oluşturuldu',
  'availability.generatedBody': 'Önümüzdeki 4 hafta için {count} slot oluşturuldu.',
  'availability.couldNotGenerate': 'Slotlar oluşturulamadı',
  'profile.changePhoto': 'Fotoğraf değiştir',
  'profile.photoUploadFailed': 'Fotoğraf yüklenemedi',
  'common.somethingWentWrong': 'Bir şeyler ters gitti',
  'common.retry': 'Tekrar dene',
};

const dictionaries: Record<Language, Record<TranslationKey, string>> = { en, tr };

/** Mon–Sun short day names, matching `notification_preferences.day_of_week`. */
export const dayNamesByLanguage: Record<Language, string[]> = {
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  tr: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
};

export type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string;

function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

/** Translate a key in the given language (for use outside React). */
export function translate(
  language: Language,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  return interpolate(dictionaries[language][key], params);
}

/** BCP 47 locale for date/number formatting. */
export function localeFor(language: Language): string {
  return language === 'tr' ? 'tr-TR' : 'en-GB';
}

/** Hook giving components the current language and a `t` function. */
export function useI18n(): { language: Language; t: Translate; dayNames: string[] } {
  const language = useLanguageStore((s) => s.language);
  return useMemo(
    () => ({
      language,
      t: (key, params) => translate(language, key, params),
      dayNames: dayNamesByLanguage[language],
    }),
    [language],
  );
}
