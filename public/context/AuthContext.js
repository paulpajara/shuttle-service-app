/**
 * AuthContext
 * - manages user state & token persistence
 * - supports SecureStore on mobile and AsyncStorage on web
 * - registers Expo push token on login/restore
 * - initializes Socket.IO after login
 * - re-registers push token when app becomes active
 */

import React, { createContext, useState, useEffect, useRef } from "react";
import { Platform, AppState } from "react-native";
import * as Notifications from "expo-notifications";

// STORAGE (web uses AsyncStorage, mobile uses SecureStore)
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

// API + Socket
import { api } from "../api/axios";
import { initSocket, disconnectSocket } from "../api/socket";

export const AuthContext = createContext();

/* ============================================================
   STORAGE HELPERS – WEB FIX
   ============================================================ */

async function saveToken(key, value) {
    if (Platform.OS === "web") return AsyncStorage.setItem(key, value);
    return SecureStore.setItemAsync(key, value);
}

async function loadToken(key) {
    if (Platform.OS === "web") return AsyncStorage.getItem(key);
    return SecureStore.getItemAsync(key);
}

async function deleteToken(key) {
    if (Platform.OS === "web") return AsyncStorage.removeItem(key);
    return SecureStore.deleteItemAsync(key);
}

/* ============================================================
   AUTH PROVIDER
   ============================================================ */

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [ready, setReady] = useState(false);

    const appState = useRef(AppState.currentState);

    /* ----------------------------------------
       RESTORE LOGIN ON APP START
    ---------------------------------------- */
    useEffect(() => {
        (async () => {
            const token = await loadToken("token");

            if (token) {
                try {
                    const res = await api.get("/auth/me");
                    if (res.data?.user) {
                        setUser(res.data.user);
                        initSocket(token);
                        await ensurePushTokenRegistered();
                    } else {
                        await deleteToken("token");
                    }
                } catch (err) {
                    console.warn("Auth restore failed:", err.message);
                    await deleteToken("token");
                }
            }

            setReady(true);
        })();

        // AppState listener (mobile only)
        const subscription =
            AppState.addEventListener?.("change", handleAppStateChange);

        return () => subscription?.remove?.();
    }, []);

    /* ----------------------------------------
       Re-register push token when returning to foreground
    ---------------------------------------- */
    async function handleAppStateChange(next) {
        if (appState.current.match(/inactive|background/) && next === "active") {
            try {
                await ensurePushTokenRegistered();
            } catch (err) {
                console.warn("Push token re-register failed:", err.message);
            }
        }
        appState.current = next;
    }

    /* ----------------------------------------
       Register Expo Push Token
    ---------------------------------------- */
    async function ensurePushTokenRegistered() {
        try {
            // WEB DOES NOT SUPPORT NOTIFICATIONS → skip
            if (Platform.OS === "web") return null;

            const { status: existingStatus } =
                await Notifications.getPermissionsAsync();

            let finalStatus = existingStatus;
            if (existingStatus !== "granted") {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }

            if (finalStatus !== "granted") {
                console.warn("Push notifications not granted.");
                return null;
            }

            const tokenData = await Notifications.getExpoPushTokenAsync();
            const token = tokenData?.data;
            if (!token) return null;

            const savedToken = await loadToken("pushToken");
            if (savedToken === token) return token;

            // Send to backend
            try {
                await api.post("/notifications/register", { token });
                await saveToken("pushToken", token);
            } catch (err) {
                console.warn("Backend token register failed:", err.message);
            }

            return token;
        } catch (err) {
            console.warn("Push token error:", err.message);
            return null;
        }
    }

    /* ----------------------------------------
       LOGIN FUNCTION
    ---------------------------------------- */
    async function login(email, password) {
        const res = await api.post("/auth/login", { email, password });

        if (res.data?.token) {
            await saveToken("token", res.data.token);
            setUser(res.data.user);
            initSocket(res.data.token);

            await ensurePushTokenRegistered();
        }

        return res.data;
    }

    /* ----------------------------------------
       REGISTER FUNCTION
    ---------------------------------------- */
    async function register(payload) {
        const res = await api.post("/auth/register", payload);
        return res.data;
    }

    /* ----------------------------------------
       LOGOUT FUNCTION
    ---------------------------------------- */
    async function logout() {
        await deleteToken("token");
        disconnectSocket();
        setUser(null);
    }

    /* ----------------------------------------
       PROVIDER
    ---------------------------------------- */
    return (
        <AuthContext.Provider
            value={{
                user,
                ready,
                login,
                register,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
