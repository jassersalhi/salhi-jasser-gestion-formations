import { DatePipe } from '@angular/common';
import { Component, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Registration, Session } from '../../core/models';
import { NotificationService } from '../../core/notification.service';
import { RegistrationService, SessionService } from '../../core/data.services';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';

@Component({
  selector: 'app-admin-registrations',
  imports: [DatePipe, RouterLink, ConfirmDialogComponent],
  template: `
    <a routerLink="/admin/sessions">← Retour aux sessions</a>
    <div class="toolbar"><h1>Inscrits : {{ session()?.title }}</h1><button class="btn" [disabled]="!regs().length" (click)="exportCsv()">Exporter les présences CSV</button></div>
    <section class="scanner-panel"><h2>Scanner un QR de présence</h2><p>Ouvrez la caméra puis scannez le code affiché par le participant.</p><button class="btn" (click)="startScanner(video)">{{ scanning() ? 'Arrêter le scanner' : 'Ouvrir la caméra' }}</button><video #video class="scanner-video" [hidden]="!scanning()" autoplay playsinline></video></section>
    @if (regs().length === 0) { <p class="empty">Aucune inscription pour cette session.</p> } @else {
      <table>
        <thead><tr><th>Nom</th><th>E-mail</th><th>Inscrit le</th><th>Inscription</th><th>Présence</th><th>Actions</th></tr></thead>
        <tbody>
          @for (r of regs(); track r.id) {
            <tr><td>{{ r.user?.name }}</td><td>{{ r.user?.email }}</td><td>{{ r.registeredAt | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td><span class="badge" [class]="'badge ' + r.status">{{ r.status }}</span></td>
              <td><select [value]="r.attendance || 'pending'" (change)="setAttendance(r, $any($event.target).value)"><option value="pending">À vérifier</option><option value="present">Présent</option><option value="absent">Absent</option></select></td>
              <td class="actions">
                @if (r.status === 'confirmed') { <button class="btn small warn" (click)="cancel(r)">Annuler</button> }
                <button class="btn small danger" (click)="toDelete.set(r)">Supprimer</button></td></tr>
          }
        </tbody>
      </table>
    }
    <app-confirm-dialog [open]="!!toDelete()" message="Supprimer définitivement cette inscription ?" (confirmed)="doDelete()" (cancelled)="toDelete.set(null)" />`,
})
export class AdminRegistrationsComponent implements OnInit, OnDestroy {
  private api = inject(RegistrationService);
  private sessionApi = inject(SessionService);
  private route = inject(ActivatedRoute);
  private notif = inject(NotificationService);
  scanning = signal(false);
  private stream?: MediaStream;
  private id = Number(this.route.snapshot.paramMap.get('id'));
  session = signal<Session | null>(null);
  regs = signal<Registration[]>([]);
  toDelete = signal<Registration | null>(null);
  ngOnInit() { this.sessionApi.get(this.id).subscribe((s) => this.session.set(s)); this.load(); }
  load() { this.api.forSession(this.id).subscribe((r) => this.regs.set(r)); }
  exportCsv() {
    const escape = (value: unknown) => {
      const text = String(value ?? '');
      const spreadsheetSafe = /^[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
    };
    const lines = [
      ['Nom', 'E-mail', 'Inscrit le', 'Statut inscription', 'Présence'].map(escape).join(','),
      ...this.regs().map((r) => [r.user?.name, r.user?.email, new Date(r.registeredAt).toLocaleString('fr-FR'), r.status, r.attendance ?? 'pending'].map(escape).join(',')),
    ];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `presences-session-${this.id}.csv`; link.click(); URL.revokeObjectURL(url);
  }
  setAttendance(r: Registration, status: 'pending' | 'present' | 'absent') { this.api.setAttendance(r.id, status).subscribe(() => { this.notif.success('Présence mise à jour.'); this.load(); }); }
  async startScanner(video: HTMLVideoElement) {
    if (this.scanning()) { this.stopScanner(); return; }
    if (!(window as any).BarcodeDetector) { this.notif.error('La lecture QR n’est pas prise en charge par ce navigateur. Utilisez le menu de présence.'); return; }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      this.scanning.set(true); video.srcObject = this.stream; await video.play();
      const detector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
      const scan = async () => {
        if (!this.scanning()) return;
        const codes = await detector.detect(video);
        if (codes.length) {
          this.api.checkIn(codes[0].rawValue).subscribe({ next: () => { this.notif.success('Présence enregistrée.'); this.stopScanner(); this.load(); }, error: () => this.stopScanner() });
          return;
        }
        requestAnimationFrame(scan);
      };
      void scan();
    } catch { this.notif.error('Impossible d’ouvrir la caméra. Vérifiez les autorisations du navigateur.'); this.stopScanner(); }
  }
  private stopScanner() { this.scanning.set(false); this.stream?.getTracks().forEach((track) => track.stop()); this.stream = undefined; }
  ngOnDestroy() { this.stopScanner(); }
  cancel(r: Registration) { this.api.cancel(r.id).subscribe(() => { this.notif.success('Inscription annulée'); this.load(); }); }
  doDelete() {
    const r = this.toDelete(); this.toDelete.set(null);
    if (r) this.api.remove(r.id).subscribe(() => { this.notif.success('Inscription supprimée'); this.load(); });
  }
}
