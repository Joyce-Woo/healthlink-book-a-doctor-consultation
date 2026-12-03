import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, finalize, of } from 'rxjs';

interface Doctor {
  id: string;
  name: string;
  specialty: string;
  availability: string;
  initials: string;
  tone: string;
}

interface Consultation {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  type: 'Chat' | 'Video';
  preferredTime: string;
  reason: string;
  status: 'Scheduled' | 'Completed';
}

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);
  protected readonly doctors = signal<Doctor[]>([]);
  protected readonly consultations = signal<Consultation[]>([]);
  protected readonly selectedDoctor = signal<Doctor | null>(null);
  protected readonly consultationType = signal<'Chat' | 'Video'>('Chat');
  protected readonly preferredTime = signal('');
  protected readonly reason = signal('');
  protected readonly loadingDoctors = signal(true);
  protected readonly loadingConsultations = signal(true);
  protected readonly submitting = signal(false);
  protected readonly bookingError = signal('');
  protected readonly doctorsError = signal('');
  protected readonly availableSlots = this.makeSlots();

  ngOnInit(): void {
    this.http.get<Doctor[]>('/api/doctors').pipe(
      catchError(() => {
        this.doctorsError.set('Could not connect to the API. Start the backend with npm run dev.');
        return of([]);
      }),
      finalize(() => this.loadingDoctors.set(false)),
    ).subscribe((doctors) => this.doctors.set(doctors));

    this.refreshConsultations();
  }

  protected openBooking(doctor: Doctor): void {
    this.selectedDoctor.set(doctor);
    this.consultationType.set('Chat');
    this.preferredTime.set(this.availableSlots[0]?.value ?? '');
    this.reason.set('');
    this.bookingError.set('');
  }

  protected closeBooking(): void {
    this.selectedDoctor.set(null);
    this.bookingError.set('');
  }

  protected submitBooking(event: SubmitEvent): void {
    event.preventDefault();
    const doctor = this.selectedDoctor();
    if (!doctor || !this.preferredTime() || this.reason().trim().length < 5) {
      this.bookingError.set('Choose a time and enter at least 5 characters for the reason.');
      return;
    }

    this.submitting.set(true);
    this.bookingError.set('');
    this.http.post<Consultation>('/api/consultations', {
      doctorId: doctor.id,
      type: this.consultationType(),
      preferredTime: this.preferredTime(),
      reason: this.reason().trim(),
      patientId: 'patient-jamie-lee',
    }).pipe(finalize(() => this.submitting.set(false))).subscribe({
      next: () => {
        this.refreshConsultations();
        this.closeBooking();
      },
      error: (error) => this.bookingError.set(error.error?.error ?? 'Booking failed. Please try again.'),
    });
  }

  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('en-MY', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit',
    }).format(new Date(value));
  }

  private refreshConsultations(): void {
    this.http.get<Consultation[]>('/api/consultations', { params: { patientId: 'patient-jamie-lee' } }).pipe(
      catchError(() => of([])),
      finalize(() => this.loadingConsultations.set(false)),
    ).subscribe((consultations) => this.consultations.set(consultations));
  }

  private makeSlots(): { value: string; label: string }[] {
    const slots: { value: string; label: string }[] = [];
    const now = new Date();
    for (let day = 0; day < 5; day++) {
      for (const hour of [9, 11, 14, 16, 19]) {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, hour, 0, 0);
        if (date.getTime() > now.getTime() + 30 * 60 * 1000) {
          slots.push({
            value: date.toISOString(),
            label: new Intl.DateTimeFormat('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(date),
          });
        }
      }
    }
    return slots;
  }
}
