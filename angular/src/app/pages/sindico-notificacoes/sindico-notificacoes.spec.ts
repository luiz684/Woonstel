import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SindicoNotificacoes } from './sindico-notificacoes';

describe('SindicoNotificacoes', () => {
  let component: SindicoNotificacoes;
  let fixture: ComponentFixture<SindicoNotificacoes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SindicoNotificacoes],
    }).compileComponents();

    fixture = TestBed.createComponent(SindicoNotificacoes);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
