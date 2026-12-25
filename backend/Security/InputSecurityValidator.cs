using System;
using System.Net;
using System.Text.RegularExpressions;

namespace Kitchen.Api.Security
{
    public static class InputSecurityValidator
    {
        private static readonly Regex DangerousPatternRegex = new(
            @"<\s*script\b|<\s*/\s*script\s*>|javascript\s*:|vbscript\s*:|on\w+\s*=|<\s*iframe\b|<\s*object\b|<\s*embed\b|<\s*svg\b[^>]*on\w+|expression\s*\(|document\s*\.\s*cookie|window\s*\.\s*location|eval\s*\(|<\s*img\b[^>]*onerror|(\bUNION\b\s+\bSELECT\b|\bDROP\b\s+\bTABLE\b|;\s*DELETE\s+FROM\b)",
            RegexOptions.IgnoreCase | RegexOptions.Compiled
        );

        private static readonly Regex EmailRegex = new(
            @"^[^\s@<>""']+@[^\s@<>""']+\.[^\s@<>""']{2,}$",
            RegexOptions.Compiled
        );

        private static readonly Regex PhoneRegex = new(
            @"^\+?[0-9\s\-()]{8,20}$",
            RegexOptions.Compiled
        );

        public static bool ContainsDangerousPayload(string? input)
        {
            if (string.IsNullOrWhiteSpace(input)) return false;
            return DangerousPatternRegex.IsMatch(input);
        }

        public static string SanitizeText(string? input, int maxLength = 500)
        {
            if (string.IsNullOrWhiteSpace(input)) return string.Empty;
            var trimmed = input.Trim();
            if (trimmed.Length > maxLength) trimmed = trimmed[..maxLength];
            // Strip any residual HTML tags and encode angle brackets
            var withoutTags = Regex.Replace(trimmed, "<.*?>", string.Empty);
            return WebUtility.HtmlEncode(withoutTags);
        }

        public static string SanitizePlain(string? input, int maxLength = 500)
        {
            if (string.IsNullOrWhiteSpace(input)) return string.Empty;
            var trimmed = input.Trim();
            if (trimmed.Length > maxLength) trimmed = trimmed[..maxLength];
            return Regex.Replace(trimmed, @"[<>]", string.Empty);
        }

        public static (bool IsValid, string? Error) ValidateEmail(string? email)
        {
            if (string.IsNullOrWhiteSpace(email))
                return (false, "Email is required.");
            if (ContainsDangerousPayload(email))
                return (false, "Invalid characters detected in email.");
            if (!EmailRegex.IsMatch(email.Trim()))
                return (false, "Please provide a valid email address.");
            return (true, null);
        }

        public static (bool IsValid, string? Error) ValidatePassword(string? password)
        {
            if (string.IsNullOrWhiteSpace(password))
                return (false, "Password is required.");
            if (password.Length < 8)
                return (false, "Password must be at least 8 characters long.");
            if (!Regex.IsMatch(password, @"[A-Z]") || !Regex.IsMatch(password, @"[a-z]") || !Regex.IsMatch(password, @"[0-9]"))
                return (false, "Password must include uppercase, lowercase, and at least one number.");
            return (true, null);
        }

        public static (bool IsValid, string? Error) ValidatePhone(string? phone)
        {
            if (string.IsNullOrWhiteSpace(phone))
                return (false, "Phone number is required.");
            if (ContainsDangerousPayload(phone))
                return (false, "Invalid characters detected in phone number.");
            if (!PhoneRegex.IsMatch(phone.Trim()))
                return (false, "Please enter a valid phone number (e.g. +905551234567).");
            return (true, null);
        }
    }
}
