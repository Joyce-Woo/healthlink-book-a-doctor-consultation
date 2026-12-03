import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;

  const doctors = [
    { id: 'dr-sarah-lim', name: 'Dr. Sarah Lim', specialty: 'General Practitioner', availability: 'Available now', initials: 'SL', tone: 'coral' },
    { id: 'dr-aiman-rashid', name: 'Dr. Aiman Rashid', specialty: 'Family Medicine', availability: 'Available now', initials: 'AR', tone: 'teal' },
    { id: 'dr-priya-nair', name: 'Dr. Priya Nair', specialty: 'Internal Medicine', availability: 'Available now', initials: 'PN', tone: 'violet' },
  ];

  const consultations = [
    { id: 'visit-1', doctorId: 'dr-sarah-lim', doctorName: 'Dr. Sarah Lim', specialty: 'General Practitioner', type: 'Chat', preferredTime: '2030-01-02T09:00:00.000Z', reason: 'Follow-up', status: 'Scheduled' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    http.expectOne('/api/doctors').flush(doctors);
    http.expectOne((request) => request.url === '/api/consultations' && request.params.get('patientId') === 'patient-jamie-lee').flush(consultations);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('renders the available doctors and consultation history from the API', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelectorAll('.doctor-card')).toHaveLength(3);
    expect(element.querySelector('.doctors-panel')?.textContent).toContain('Dr. Sarah Lim');
    expect(element.querySelector('.consultations-panel')?.textContent).toContain('Scheduled');
    expect(element.querySelector('.consultation-arrow')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('submits a booking and refreshes consultation history', () => {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.book-button')!.click();
    fixture.detectChanges();

    expect(element.querySelector('.booking-panel')?.textContent).toContain('Book Consultation');

    const videoOption = element.querySelectorAll<HTMLButtonElement>('.type-option')[1];
    videoOption.click();

    const timeField = element.querySelector<HTMLSelectElement>('#preferred-time')!;
    expect(timeField.options.length).toBeGreaterThan(0);
    timeField.value = timeField.options[0].value;
    timeField.dispatchEvent(new Event('change'));

    const reasonField = element.querySelector<HTMLTextAreaElement>('#reason')!;
    reasonField.value = 'Discuss recurring headaches';
    reasonField.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    element.querySelector<HTMLFormElement>('.booking-panel form')!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const bookingRequest = http.expectOne((request) => request.url === '/api/consultations' && request.method === 'POST');
    expect(bookingRequest.request.body).toMatchObject({
      doctorId: 'dr-sarah-lim',
      type: 'Video',
      preferredTime: timeField.value,
      reason: 'Discuss recurring headaches',
      patientId: 'patient-jamie-lee',
    });

    const bookedVisit = {
      id: 'visit-new',
      doctorId: 'dr-sarah-lim',
      doctorName: 'Dr. Sarah Lim',
      specialty: 'General Practitioner',
      type: 'Video',
      preferredTime: timeField.value,
      reason: 'Discuss recurring headaches',
      status: 'Scheduled',
    };
    bookingRequest.flush(bookedVisit);
    fixture.detectChanges();

    const refreshRequest = http.expectOne((request) => request.url === '/api/consultations' && request.method === 'GET');
    expect(refreshRequest.request.params.get('patientId')).toBe('patient-jamie-lee');
    refreshRequest.flush([bookedVisit]);
    fixture.detectChanges();

    expect(element.querySelector('.booking-panel')).toBeNull();
    expect(element.querySelector('.consultations-panel')?.textContent).toContain('Video');
    expect(element.querySelector('.consultation-row')?.textContent).toContain('Dr. Sarah Lim');
  });
});
