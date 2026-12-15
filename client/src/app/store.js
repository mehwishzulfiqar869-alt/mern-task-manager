import { configureStore } from "@reduxjs/toolkit";
import taskReducer from "./taskSlice";
import authReducer from "./authSlice";
import { assessmentApi } from "./assessmentApi";


export const store = configureStore({
    reducer :
    {   tasks:taskReducer,
        auth:authReducer,
        [assessmentApi.reducerPath]:assessmentApi.reducer
    } ,
    middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(assessmentApi.middleware),
})