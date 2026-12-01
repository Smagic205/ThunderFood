package com.thunderfood.backend.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ResetPasswordRequest {
    @NotBlank(message = "Email không được để trống")
    @Size(max = 150, message = "Email tối đa 150 ký tự")
    @Email(message = "Email không đúng định dạng")
    private String email;

    @NotBlank(message = "Mã OTP không được để trống")
    @Size(max = 20, message = "Mã OTP không hợp lệ")
    private String otp;

    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*[@#$%^&+=!_]).{8,64}$",
             message = "Mật khẩu phải từ 8-64 ký tự, chứa ít nhất một chữ hoa và một ký tự đặc biệt")
    private String newPassword;
}
