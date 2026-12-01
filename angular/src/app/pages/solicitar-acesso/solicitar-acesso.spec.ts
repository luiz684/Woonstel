import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SolicitarAcesso } from './solicitar-acesso';

describe('SolicitarAcesso', () => {
  let component: SolicitarAcesso;
  let fixture: ComponentFixture<SolicitarAcesso>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitarAcesso],
    }).compileComponents();

    fixture = TestBed.createComponent(SolicitarAcesso);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
