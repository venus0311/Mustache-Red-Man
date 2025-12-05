import Vue from 'vue';
import store from '@/store';
import {
  signin,
  signup,
  fetchUserInfo,
  verifyEmailRequest,
  resendVerificationRequest,
  forgotPasswordRequest,
  resetPasswordRequest,
} from '@/lib/api';
import { socket } from '@/lib/socket';

const state = Vue.observable({
  user: null,
  isLoggedIn: false,
  activeNetwork: 'mainnet',
});

let socketListenersRegistered = false;
let joinedRoomUserId = null;

function notify(type, message) {
  store.dispatch('notificationShow', { type, message });
}

function pickFirstDefined(...values) {
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (value !== undefined && value !== null) {
      return value;
    }
  }
  return undefined;
}

function safeGet(obj, path) {
  return path.reduce((acc, key) => {
    if (acc === undefined || acc === null) {
      return undefined;
    }
    return acc[key];
  }, obj);
}

function getDisplayBalance(user) {
  if (!user) {
    return 0;
  }

  if (state.activeNetwork === 'mainnet') {
    return Number(pickFirstDefined(user.realBalance, user.balance, 0));
  }

  return Number(pickFirstDefined(user.testBalance, user.balance, 0));
}

function setUser(user) {
  if (user) {
    state.user = {
      ...user,
      balance: getDisplayBalance(user),
    };
    state.isLoggedIn = true;
  } else {
    state.user = null;
    state.isLoggedIn = false;
  }

  syncSocketSubscription();
}

function updateUserPartial(partial = {}, explicitBalance) {
  if (!state.user) {
    return;
  }

  const merged = {
    ...state.user,
    ...partial,
  };

  merged.balance =
    explicitBalance !== undefined ? explicitBalance : getDisplayBalance(merged);

  state.user = merged;
}

async function fetchAndSetUser(token) {
  const incoming = await fetchUserInfo(token);
  if (incoming && incoming.message === 'Unauthorized') {
    localStorage.removeItem('token');
    setUser(null);
    return;
  }
  setUser(incoming);
}

export async function checkAuth() {
  try {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      return;
    }
    await fetchAndSetUser(token);
  } catch (error) {
    console.error('Error checking auth status:', error);
    setUser(null);
  }
}

export async function setUserBalance(token) {
  try {
    await fetchAndSetUser(token);
  } catch (error) {
    console.error('Update user balance error:', error);
    throw error;
  }
}

export async function login(usernameOrEmail, password) {
  try {
    const res = await signin(usernameOrEmail, password);
    if (res.access_token) {
      localStorage.setItem('token', res.access_token);
      await fetchAndSetUser(res.access_token);
      notify('success', 'Login successful!');
      return res;
    }

    if (res && res.error) {
      switch (res.error) {
        case 'EMAIL_NOT_VERIFIED':
          notify('warning', 'Your email is not verified. Please verify before logging in.');
          break;
        case 'INVALID_PASSWORD':
          notify('error', 'Invalid password. Please try again.');
          break;
        case 'EMAIL_NOT_FOUND':
        case 'USERNAME_NOT_FOUND':
          notify('error', 'User not found. Please check your credentials.');
          break;
        default:
          notify('error', res.message || 'Login failed. Please try again.');
      }
    } else {
      notify('error', 'Unexpected response from server.');
    }

    return res;
  } catch (error) {
    console.error('Login error:', error);
    const message =
      safeGet(error, ['response', 'data', 'message']) ||
      (error && error.message) ||
      'An unexpected error occurred during login.';
    notify('error', message);
    throw error;
  }
}

export async function register(username, email, password) {
  try {
    const result = await signup(username, email, password);
    if (result.success) {
      notify('success', result.msg || 'Registration successful');
    } else {
      notify('error', result.msg || 'Registration failed');
    }
    return result;
  } catch (error) {
    notify('error', 'Registration failed');
    throw error;
  }
}

export async function verifyEmail(email, code) {
  try {
    const result = await verifyEmailRequest(email, code);
    if (result.success && result.access_token) {
      localStorage.setItem('token', result.access_token);
      await fetchAndSetUser(result.access_token);
      notify('success', result.msg || 'Email verified successfully');
    } else {
      notify('error', result.msg || 'Verification failed');
    }
  } catch (error) {
    console.error('Email verification error:', error);
    notify('error', 'Email verification failed');
    throw error;
  }
}

export async function resendVerificationCode(email) {
  try {
    const result = await resendVerificationRequest(email);
    if (result.success) {
      notify('success', result.msg || 'Verification code resent successfully');
    } else {
      notify('error', result.msg || 'Failed to resend verification code');
    }
  } catch (error) {
    console.error('Resend verification code error:', error);
    notify('error', 'Failed to resend verification code');
    throw error;
  }
}

export async function forgotPassword(email) {
  try {
    await forgotPasswordRequest(email);
    notify('success', 'Password reset email sent!');
  } catch (error) {
    notify('error', (error && error.message) || 'Failed to send reset email');
  }
}

export async function resetPassword(token, newPassword) {
  try {
    await resetPasswordRequest(token, newPassword);
    notify('success', 'Password reset successful!');
  } catch (error) {
    notify('error', (error && error.message) || 'Failed to reset password');
  }
}

export function logout() {
  setUser(null);
  localStorage.removeItem('token');
}

export function setActiveNetwork(network) {
  if (state.activeNetwork === network) {
    return;
  }
  state.activeNetwork = network;
  if (state.user) {
    updateUserPartial({}, getDisplayBalance(state.user));
  }
}

export function useUser() {
  return {
    state,
    get user() {
      return state.user;
    },
    get isLoggedIn() {
      return state.isLoggedIn;
    },
    login,
    register,
    verifyEmail,
    resendVerificationCode,
    forgotPassword,
    resetPassword,
    setUserBalance,
    logout,
    checkAuth,
    setActiveNetwork,
  };
}

checkAuth().catch(() => undefined);

function handleDepositConfirmed(data) {
  if (!state.user) {
    return;
  }
  const updates = {};
  let displayBalance;

  if (data.balanceType === 'realBalance') {
    const nextReal = Number(
      pickFirstDefined(data.newRealBalance, data.newBalance, state.user.realBalance)
    );
    updates.realBalance = nextReal;
    displayBalance = nextReal;
  } else if (data.balanceType === 'testBalance') {
    const nextTest = Number(
      pickFirstDefined(data.newTestBalance, data.newBalance, state.user.testBalance)
    );
    updates.testBalance = nextTest;
    displayBalance = nextTest;
  } else {
    const nextReal = pickFirstDefined(data.newRealBalance, data.newBalance);
    if (nextReal !== undefined) {
      updates.realBalance = Number(nextReal);
    }
    if (data.newTestBalance !== undefined) {
      updates.testBalance = Number(data.newTestBalance);
    }
    displayBalance =
      state.activeNetwork === 'mainnet'
        ? Number(pickFirstDefined(updates.realBalance, state.user.realBalance))
        : Number(pickFirstDefined(updates.testBalance, state.user.testBalance));
  }

  updateUserPartial(updates, displayBalance);
  notify('success', `Deposit confirmed: +${data.amount} ${data.token}`);
}

function handleCasinoBalanceUpdate(data) {
  if (!state.user) {
    return;
  }

  const updates = {};
  let displayBalance;

  if (data.balanceType === 'testBalance') {
    updates.testBalance = Number(data.newBalance);
    displayBalance = updates.testBalance;
  } else if (data.balanceType === 'realBalance') {
    updates.realBalance = Number(data.newBalance);
    displayBalance = updates.realBalance;
  } else if (state.activeNetwork === 'mainnet') {
    updates.realBalance = Number(data.newBalance);
  } else {
    updates.testBalance = Number(data.newBalance);
  }

  updateUserPartial(updates, displayBalance);
}

function handleSportsBetPlaced(data) {
  if (!state.user) {
    return;
  }

  const updates = {};
  if (typeof data.newRealBalance === 'number') {
    updates.realBalance = Number(data.newRealBalance);
  }
  if (typeof data.newTestBalance === 'number') {
    updates.testBalance = Number(data.newTestBalance);
  }

  let displayBalance;
  if (data.balanceType === 'testBalance') {
    displayBalance = Number(pickFirstDefined(data.newTestBalance, state.user.testBalance));
  } else if (data.balanceType === 'realBalance') {
    displayBalance = Number(pickFirstDefined(data.newRealBalance, state.user.realBalance));
  } else if (state.activeNetwork === 'mainnet') {
    displayBalance = Number(
      pickFirstDefined(data.newRealBalance, data.newBalance, state.user.realBalance)
    );
  } else {
    displayBalance = Number(pickFirstDefined(data.newTestBalance, state.user.testBalance));
  }

  updateUserPartial(updates, displayBalance);

  notify(
    'success',
    `${data.betType === 'parlay' ? 'Parlay' : 'Bet'} placed! -$${data.betAmount.toFixed(
      2
    )} | Potential win: $${data.potentialPayout.toFixed(2)}`
  );
}

function handleWithdrawalCreated(data) {
  if (!state.user) {
    return;
  }

  const updates = {};
  let displayBalance;

  if (data.balanceType === 'testBalance') {
    const nextTest = Number(
      pickFirstDefined(data.newTestBalance, data.newBalance, state.user.testBalance)
    );
    updates.testBalance = nextTest;
    displayBalance = nextTest;
  } else {
    const nextReal = Number(
      pickFirstDefined(data.newRealBalance, data.newBalance, state.user.realBalance)
    );
    updates.realBalance = nextReal;
    displayBalance = nextReal;
  }

  if (data.newTestBalance !== undefined) {
    updates.testBalance = Number(data.newTestBalance);
  }

  updateUserPartial(updates, displayBalance);

  notify(
    'info',
    `Withdrawal initiated: -$${data.amount.toFixed(2)} ${data.token} (Fee: $${data.fee.toFixed(2)})`
  );
}

function registerSocketListeners() {
  if (socketListenersRegistered) {
    return;
  }
  socket.on('deposit_confirmed', handleDepositConfirmed);
  socket.on('casino_balance_update', handleCasinoBalanceUpdate);
  socket.on('sports_bet_placed', handleSportsBetPlaced);
  socket.on('withdrawal_created', handleWithdrawalCreated);
  socketListenersRegistered = true;
}

function unregisterSocketListeners() {
  if (!socketListenersRegistered) {
    return;
  }
  socket.off('deposit_confirmed', handleDepositConfirmed);
  socket.off('casino_balance_update', handleCasinoBalanceUpdate);
  socket.off('sports_bet_placed', handleSportsBetPlaced);
  socket.off('withdrawal_created', handleWithdrawalCreated);
  socketListenersRegistered = false;
}

function ensureSocketConnection() {
  if (!state.user || !state.user.id) {
    return;
  }

  registerSocketListeners();

  if (!socket.connected) {
    socket.connect();
  }

  if (joinedRoomUserId !== state.user.id) {
    const room = `user_${state.user.id}`;
    socket.emit('join_room', { room });
    joinedRoomUserId = state.user.id;
    console.log('🟢 Joined socket room:', room);
  }
}

function teardownSocketConnection() {
  unregisterSocketListeners();
  if (socket.connected) {
    socket.disconnect();
  }
  joinedRoomUserId = null;
}

function syncSocketSubscription() {
  if (state.user && state.user.id) {
    ensureSocketConnection();
  } else {
    teardownSocketConnection();
  }
}

