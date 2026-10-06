import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { TextInput } from 'react-native';
import { Button } from '../Button';
import { Input } from '../Input';
import { StepBar } from '../StepBar';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

function render(el: React.ReactElement) {
  let r!: TestRenderer.ReactTestRenderer;
  act(() => {
    r = TestRenderer.create(el);
  });
  return r;
}
const texts = (r: TestRenderer.ReactTestRenderer) =>
  r.root.findAll((n) => (n.type as any) === 'Text' || (n.type as any)?.displayName === 'Text').map((n) => n.children.join(''));
const byRole = (r: TestRenderer.ReactTestRenderer, role: string): ReactTestInstance[] =>
  r.root.findAll((n) => n.props?.accessibilityRole === role && typeof n.type !== 'string');

describe('Button', () => {
  it('est actif par defaut et appelle onPress', () => {
    const onPress = jest.fn();
    const r = render(<Button label="Se connecter" onPress={onPress} />);
    const btn = byRole(r, 'button')[0];
    expect(btn.props.accessibilityState).toEqual({ disabled: false, busy: false });
    act(() => btn.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('est desactive et occupe pendant loading', () => {
    const r = render(<Button label="Envoi" loading onPress={jest.fn()} />);
    const btn = byRole(r, 'button')[0];
    expect(btn.props.accessibilityState).toEqual({ disabled: true, busy: true });
    expect(btn.props.disabled).toBe(true);
  });

  it('est desactive avec disabled (sans busy)', () => {
    const r = render(<Button label="Envoi" disabled />);
    expect(byRole(r, 'button')[0].props.accessibilityState).toEqual({ disabled: true, busy: false });
  });
});

describe('Input', () => {
  it('mode password : masque puis affiche au tap', () => {
    const r = render(<Input password label="Mot de passe" />);
    const field = () => r.root.findByType(TextInput);
    expect(field().props.secureTextEntry).toBe(true);
    const toggle = () => byRole(r, 'button')[0];
    expect(toggle().props.accessibilityLabel).toBe('Afficher le mot de passe');
    act(() => toggle().props.onPress());
    expect(field().props.secureTextEntry).toBe(false);
    expect(toggle().props.accessibilityLabel).toBe('Masquer le mot de passe');
    act(() => toggle().props.onPress());
    expect(field().props.secureTextEntry).toBe(true);
  });

  it('sans password : pas de bouton Afficher/Masquer', () => {
    const r = render(<Input label="Email" />);
    expect(byRole(r, 'button')).toHaveLength(0);
  });

  it('affiche le message d erreur', () => {
    const r = render(<Input label="Email" error="Email invalide" />);
    expect(texts(r)).toContain('Email invalide');
  });

  it('n affiche pas d erreur quand error est vide', () => {
    const r = render(<Input label="Email" />);
    expect(texts(r)).not.toContain('Email invalide');
  });

  it('propage onFocus / onBlur', () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const r = render(<Input onFocus={onFocus} onBlur={onBlur} />);
    const f = r.root.findByType(TextInput);
    act(() => f.props.onFocus({}));
    act(() => r.root.findByType(TextInput).props.onBlur({}));
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
  });
});

describe('StepBar', () => {
  const segments = (r: TestRenderer.ReactTestRenderer) =>
    r.root.findAll((n) => typeof n.props?.className === 'string' && /h-\[4px\]/.test(n.props.className) && typeof n.type === 'string');
  const active = (s: ReactTestInstance[]) => s.filter((n) => /bg-v-accent/.test(n.props.className));

  it.each([[1], [2], [3]])('step=%i sur 3 : %i segments actifs', (step) => {
    const r = render(<StepBar step={step} total={3} />);
    const s = segments(r);
    expect(s).toHaveLength(3);
    expect(active(s)).toHaveLength(step);
    expect(texts(r).join('')).toContain(`${step}/3`);
  });
});
