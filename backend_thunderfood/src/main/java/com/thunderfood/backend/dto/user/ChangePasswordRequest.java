package com.thunderfood.backend.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChangePasswordRequest {

    @NotBlank(message = "Vui lòng nhập mật khẩu hiện tại")
    private String currentPassword;

    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Pattern(
            regexp = "^(?=.*[A-Z])(?=.*[@#$%^&+=!_]).{8,64}$",
            message = "Mật khẩu mới phải từ 8-64 ký tự, chứa ít nhất một chữ hoa và một ký tự đặc biệt"
    )
    private String newPassword;
}
