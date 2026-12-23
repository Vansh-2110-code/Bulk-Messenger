import actions
import importlib

import pandas as pd
import time
import os
import sys
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.common.exceptions import TimeoutException, NoSuchElementException
import urllib.parse
from datetime import datetime

# Fix Windows console encoding for emojis
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except:
        pass

try:
    from ml_optimizer import get_optimizer
    from email_analytics import get_analytics
    ML_ENABLED = True
    print("✅ ML Optimization enabled!")
except ImportError:
    ML_ENABLED = False
    print("⚠️  ML modules not found. Running in standard mode.")

EXCEL_FILE = "contacts.xlsx"
YOUR_MOBILE_NUMBER = "9993523379"
YOUR_GMAIL_ID = "[EMAIL_ADDRESS]"
def init_whatsapp_driver(cancel_check=None, confirm_check=None, on_waiting=None, on_finished=None, on_driver_created=None):
    print("\n[WhatsApp] Initializing Chrome browser...")
    options = webdriver.ChromeOptions()
    
    user_data_dir = os.path.join(os.getcwd(), "chrome_profiles", "whatsapp")
    os.makedirs(user_data_dir, exist_ok=True)
    
    # --- FIX: Remove stale Chrome SingletonLock that blocks reuse ---
    locks = [
        os.path.join(user_data_dir, "SingletonLock"),
        os.path.join(user_data_dir, "Default", "SingletonLock")
    ]
    for lock_path in locks:
        if os.path.lexists(lock_path):
            try:
                os.remove(lock_path)
                print(f"[WhatsApp] Removed stale Chrome profile lock: {lock_path}")
            except Exception as e:
                print(f"[WhatsApp] Warning: Could not remove profile lock {lock_path}: {e}")
            
    # Use proper path formatting to avoid ERR_INVALID_ARGUMENT
    user_data_dir = os.path.abspath(user_data_dir).replace("\\", "/")
    
    print(f"[WhatsApp] Using profile directory: {user_data_dir}")
    options.add_argument(f"--user-data-dir={user_data_dir}")
    
    # CRITICAL: Specify profile directory to ensure session persistence
    options.add_argument("--profile-directory=Default")
    
    # Anti-detection features
    options.add_argument("--disable-blink-features=AutomationControlled")
    options.add_experimental_option("excludeSwitches", ["enable-automation", "enable-logging"])
    options.add_experimental_option('useAutomationExtension', False)
    
    # Suppress console errors (like net error -2)
    options.add_argument("--log-level=3")
    
    is_headless = os.environ.get("HEADLESS") == "true" or (sys.platform.startswith("linux") and not os.environ.get("DISPLAY"))
    
    if sys.platform.startswith("linux"):
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        
    if is_headless:
        options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        options.add_argument("--window-size=1920,1080")
        options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    else:
        options.add_argument("--start-maximized")
    options.add_argument("--disable-popup-blocking")
    options.page_load_strategy = 'normal'
    
    # Add preferences to ensure session persistence
    prefs = {
        "profile.default_content_setting_values.notifications": 2,
        "credentials_enable_service": False,
        "profile.password_manager_enabled": False,
        # Enable cookies and local storage to save WhatsApp session
        "profile.default_content_settings.cookies": 1,
        "profile.cookie_controls_mode": 0,
        # Enable IndexedDB for WhatsApp Web session storage
        "profile.content_settings.exceptions.indexed_db": {
            "https://web.whatsapp.com,*": {
                "setting": 1
            }
        },
        # Ensure local storage is enabled
        "profile.content_settings.exceptions.local_storage": {
            "https://web.whatsapp.com,*": {
                "setting": 1
            }
        }
    }
    options.add_experimental_option("prefs", prefs)
    
    try:
        driver = webdriver.Chrome(options=options)
        if on_driver_created:
            on_driver_created(driver)
        if is_headless:
            try:
                driver.set_window_size(1920, 1080)
            except Exception:
                pass
        else:
            try:
                driver.maximize_window()
            except Exception:
                pass
            if sys.platform == 'win32':
                try:
                    import ctypes
                    hwnd = ctypes.windll.user32.FindWindowW(None, driver.title)
                    if hwnd:
                        ctypes.windll.user32.SetForegroundWindow(hwnd)
                        ctypes.windll.user32.ShowWindow(hwnd, 9)  # SW_RESTORE
                except Exception:
                    pass
    except Exception as e:
        print(f"❌ [WhatsApp] Failed to start Chrome: {str(e)}")
        print("   💡 Try clearing the chrome_profiles folder and run again.")
        print("   💡 Or delete: " + os.path.join(os.getcwd(), "chrome_profiles", "whatsapp"))
        raise
    
    print("[WhatsApp] Opening WhatsApp Web...")
    driver.get("https://web.whatsapp.com")
    
    logged_in = False
    print("⏳ Checking for existing WhatsApp session...")
    try:
        # Check if already logged in (chat list or compose box present)
        WebDriverWait(driver, 6).until(
            EC.presence_of_element_located((By.XPATH, '//div[@id="pane-side"] | //div[@role="textbox"]'))
        )
        print("✅ [WhatsApp] Active session detected automatically!")
        logged_in = True
    except:
        print("ℹ️  No active WhatsApp session found. Manual login required.")

    if not logged_in:
        if on_waiting:
            on_waiting()
        
        print("\n" + "=" * 60)
        print("   WHATSAPP LOGIN — MANUAL CONFIRMATION REQUIRED")
        print("=" * 60)
        print("\n📱 Steps to log in:")
        print("   1. Look at the Chrome window that just opened")
        print("   2. Scan the QR code with your WhatsApp mobile app")
        print("      (WhatsApp → Linked Devices → Link a Device)")
        print("   3. Wait for the WhatsApp inbox to fully load")
        print("   4. Come back here and click  ✅ Confirm WhatsApp Login")
        print("\n⏸️  Waiting for you to click the Confirm button on the dashboard...")
        
        start_wait = time.time()
        try:
            while time.time() - start_wait < 300:
                if cancel_check and cancel_check():
                    print("🛑 WhatsApp login cancelled by user.")
                    break
                if confirm_check and confirm_check():
                    logged_in = True
                    break
                time.sleep(1)
        finally:
            if on_finished:
                on_finished()
    
    if logged_in:
        print("✅ [WhatsApp] Session confirmed! Ready to send messages.\n")
    else:
        if not (cancel_check and cancel_check()):
            print("❌ [WhatsApp] Confirmation timeout (5 minutes exceeded).")
            raise Exception("WhatsApp login confirmation timeout.")
    
    return driver


def init_gmail_driver(cancel_check=None, confirm_check=None, on_waiting=None, on_finished=None, on_driver_created=None):
    print("\n[Email] Initializing Gmail browser...")
    options = webdriver.ChromeOptions()
    
    user_data_dir = os.path.join(os.getcwd(), "chrome_profiles", "gmail")
    os.makedirs(user_data_dir, exist_ok=True)
    
    # --- FIX 1: Remove stale Chrome SingletonLock that blocks reuse ---
    locks = [
        os.path.join(user_data_dir, "SingletonLock"),
        os.path.join(user_data_dir, "Default", "SingletonLock")
    ]
    for lock_path in locks:
        if os.path.lexists(lock_path):
            try:
                os.remove(lock_path)
                print(f"[Email] Removed stale Chrome profile lock: {lock_path}")
            except Exception as e:
                print(f"[Email] Warning: Could not remove profile lock {lock_path}: {e}")
    
    # Use proper path formatting to avoid ERR_INVALID_ARGUMENT on Windows
    user_data_dir = os.path.abspath(user_data_dir).replace("\\", "/")
    options.add_argument(f"--user-data-dir={user_data_dir}")
    
    # CRITICAL: Specify profile directory to ensure session persistence
    options.add_argument("--profile-directory=Default")
    
    # Anti-detection features
    options.add_argument("--disable-blink-features=AutomationControlled")
    options.add_experimental_option("excludeSwitches", ["enable-automation", "enable-logging"])
    options.add_experimental_option('useAutomationExtension', False)
    
    # Suppress console errors
    options.add_argument("--log-level=3")
    
    is_headless = os.environ.get("HEADLESS") == "true" or (sys.platform.startswith("linux") and not os.environ.get("DISPLAY"))
    
    if sys.platform.startswith("linux"):
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        
    if is_headless:
        options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--disable-gpu")
        options.add_argument("--window-size=1920,1080")
        options.add_argument("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
    else:
        options.add_argument("--start-maximized")
    options.add_argument("--disable-popup-blocking")
    
    # --- FIX 2: Set page load strategy correctly via capability ---
    options.set_capability("pageLoadStrategy", "eager")
    
    # Preferences
    prefs = {
        "profile.default_content_setting_values.notifications": 2,
        "credentials_enable_service": False,
        "profile.password_manager_enabled": False
    }
    options.add_experimental_option("prefs", prefs)
    
    try:
        driver = webdriver.Chrome(options=options)
        if on_driver_created:
            on_driver_created(driver)
        if is_headless:
            try:
                driver.set_window_size(1920, 1080)
            except Exception:
                pass
        else:
            try:
                driver.maximize_window()
            except Exception:
                pass
            if sys.platform == 'win32':
                try:
                    import ctypes
                    hwnd = ctypes.windll.user32.FindWindowW(None, driver.title)
                    if hwnd:
                        ctypes.windll.user32.SetForegroundWindow(hwnd)
                        ctypes.windll.user32.ShowWindow(hwnd, 9)  # SW_RESTORE
                except Exception:
                    pass
    except Exception as e:
        print(f"❌ [Email] Failed to start Chrome: {str(e)}")
        print("   💡 Try clearing the chrome_profiles/gmail folder and run again.")
        print("   💡 Or delete: " + os.path.join(os.getcwd(), "chrome_profiles", "gmail"))
        raise
    
    print("[Email] Navigating to Gmail...")
    try:
        driver.get("https://mail.google.com")
        time.sleep(1)
    except Exception as e:
        print(f"[Email] Warning during navigation: {e}")
        
    logged_in = False
    print("⏳ Checking for existing Gmail session...")
    try:
        # Check if already logged in (Compose button or Inbox present)
        WebDriverWait(driver, 6).until(
            EC.presence_of_element_located((By.XPATH, "//div[contains(text(), 'Compose')] | //div[contains(@class, 'T-I-KE')] | //a[contains(@href, 'Logout')]"))
        )
        print("✅ [Email] Active Gmail session detected automatically!")
        logged_in = True
    except:
        print("ℹ️  No active Gmail session found. Manual login required.")

    if not logged_in:
        if on_waiting:
            on_waiting()
        
        print("\n" + "=" * 60)
        print("   GMAIL LOGIN — MANUAL CONFIRMATION REQUIRED")
        print("=" * 60)
        print("\n📧 Steps to log in:")
        print("   1. Look at the Chrome window that just opened")
        print("   2. Enter your Gmail address and click Next")
        print("   3. Enter your password and click Next")
        print("   4. Complete any 2FA verification if prompted")
        print("   5. Wait until you can see your Gmail inbox")
        print("   6. Come back here and click  ✅ Confirm Gmail Login")
        print("\n⏸️  Waiting for you to click the Confirm button on the dashboard...")
        
        start_wait = time.time()
        try:
            while time.time() - start_wait < 300:
                if cancel_check and cancel_check():
                    print("🛑 Gmail login cancelled by user.")
                    break
                if confirm_check and confirm_check():
                    logged_in = True
                    break
                time.sleep(1)
        finally:
            if on_finished:
                on_finished()
    
    if logged_in:
        print("✅ [Email] Session confirmed! Ready to send emails.\n")
    else:
        if not (cancel_check and cancel_check()):
            print("❌ [Email] Confirmation timeout (5 minutes exceeded).")
            raise Exception("Gmail login confirmation timeout.")
            
    return driver



def read_contacts():
    try:
        df = pd.read_excel(EXCEL_FILE)
        print(f"\n✅ Loaded {len(df)} contacts from {EXCEL_FILE}")
        return df
    except FileNotFoundError:
        print(f"\n❌ Error: Excel file '{EXCEL_FILE}' not found!")
        return None
    except Exception as e:
        print(f"\n❌ Error reading Excel file: {str(e)}")
        return None


def display_menu():
    print("\n" + "="*60)
    print("   BULK MESSAGING SYSTEM | Lintcloud Technologies")
    print("="*60)
    print("\n📬 Select Messaging Service:")
    print("\n[1] WhatsApp Only (Single Sign-In)")
    print("[2] Email Only (Single Sign-In)")
    print("[3] Both WhatsApp + Email (Single Sign-In for Both)")
    print("\n[0] Exit")
    print("-"*60)
    
    choice = input("\nEnter your choice (0-3): ").strip()
    return choice


def run_sending_process(choice, whatsapp_driver, gmail_driver, progress_callback=None, cancel_check=None,
                        confirm_check_whatsapp=None, confirm_check_gmail=None,
                        on_waiting_whatsapp=None, on_finished_whatsapp=None,
                        on_waiting_gmail=None, on_finished_gmail=None, username=None):
    global ML_ENABLED
    
    contacts_df = read_contacts()
    if contacts_df is None or len(contacts_df) == 0:
        print("❌ No contacts to send to.")
        return False, whatsapp_driver, gmail_driver
    
    ml_optimizer = None
    analytics = None
    if ML_ENABLED:
        try:
            ml_optimizer = get_optimizer('config.json')
            analytics = get_analytics()
            contacts_df = ml_optimizer.optimize_contact_list(contacts_df)
        except Exception as e:
            print(f"⚠️  ML initialization failed: {e}")
            ml_optimizer = None
            analytics = None
            
    use_whatsapp = choice in ['1', '3']
    use_email = choice in ['2', '3']
    
    # Check and reuse active drivers or initialize new session preserving persistent Chrome profiles
    if use_whatsapp:
        if whatsapp_driver is not None and actions.is_browser_alive(whatsapp_driver):
            print("✅ [WhatsApp] Reusing existing active browser session...")
        else:
            whatsapp_driver = init_whatsapp_driver(
                cancel_check=cancel_check,
                confirm_check=confirm_check_whatsapp,
                on_waiting=on_waiting_whatsapp,
                on_finished=on_finished_whatsapp
            )
            
    # SMTP is used for emails, no Selenium browser launch needed for email!
    pass
                
    whatsapp_success = 0
    email_success = 0
    total_contacts = len(contacts_df)
    
    # --- FIX: Initialize loop variables so the final progress_callback
    #     never raises UnboundLocalError if the loop exits before iteration 0 ---
    display_name = ''
    company = ''
    email = ''
    phone = ''
    index = 0
    
    print("\n============================================================\n   STARTING BULK MESSAGING\n============================================================\n")
    
    for index, row in contacts_df.iterrows():
        if cancel_check and cancel_check():
            print("\n🛑 Sending process cancelled by user.")
            break
            
        name = row.get('Name', '')
        if pd.isna(name) or not name or str(name).strip() == '':
            name = "Unknown Contact"
            display_name = "[No Name in Excel]"
        else:
            name = str(name).strip()
            display_name = name

        company = row.get('Company', '')
        company = '' if pd.isna(company) else str(company).strip()
            
        phone = row.get('Phone', '')
        phone = '' if pd.isna(phone) else str(phone).strip()
        
        email = row.get('Email', '')
        email = '' if pd.isna(email) else str(email).strip()
        
        # Call status callback
        if progress_callback:
            progress_callback({
                'current': index + 1,
                'total': total_contacts,
                'name': display_name,
                'company': company,
                'email': email,
                'phone': phone,
                'status': 'sending',
                'whatsapp_success': whatsapp_success,
                'email_success': email_success
            })
            
        company_suffix = f" | {company}" if company else ""
        print(f"\n--- Contact {index + 1}/{total_contacts}: {display_name}{company_suffix} ---")
        
        # Hot reload actions
        try:
            importlib.reload(actions)
        except Exception as e:
            print(f"⚠️  Hot reload failed: {e}")
            
        if use_whatsapp:
            if not phone:
                print("⚠️  [WhatsApp] No phone number found, skipping...")
            else:
                if actions.send_whatsapp_message(whatsapp_driver, str(phone), name, ml_optimizer, cancel_check=cancel_check, company=company, email=email):
                    whatsapp_success += 1
                    
        if use_email:
            if not email:
                print("⚠️  [Email] No email address found, skipping...")
            else:
                import verify_emails
                ver = verify_emails.verify_single_email(email)
                if not ver['valid']:
                    print(f"⚠️  [Email] Skipping invalid email {email} (Reason: {ver['reason']})")
                else:
                    send_start = time.time()
                    if actions.send_email_via_smtp(email, name, ml_optimizer, analytics, cancel_check=cancel_check, username=username, gmail_driver=gmail_driver, company=company, phone=phone):
                        email_success += 1
                        send_duration = time.time() - send_start
                        if ml_optimizer:
                            ml_optimizer.record_send_attempt(True, send_duration)
                        if analytics and email_success % 5 == 0:
                            analytics.print_dashboard()
                    else:
                        if ml_optimizer:
                            ml_optimizer.record_send_attempt(False)
                        
    actions.close_smtp_session()
    print("\n============================================================\n   MESSAGING COMPLETED\n============================================================\n")
    if use_whatsapp:
        print(f"✅ WhatsApp: {whatsapp_success}/{total_contacts} messages sent successfully")
    if use_email:
        print(f"✅ Email: {email_success}/{total_contacts} messages sent successfully")
        
    if ml_optimizer and email_success > 0:
        ml_optimizer.print_performance_summary()
    if analytics:
        analytics.print_dashboard()
        analytics.generate_report()
        print("\n📊 Detailed performance report saved to 'performance_report.txt'")
        
    if progress_callback:
        cancelled = cancel_check and cancel_check()
        progress_callback({
            'current': total_contacts if not cancelled else index,
            'total': total_contacts,
            'name': display_name or '-',
            'company': company or '-',
            'email': email or '-',
            'phone': phone or '-',
            'status': 'cancelled' if cancelled else 'completed',
            'whatsapp_success': whatsapp_success,
            'email_success': email_success
        })
        
    return True, whatsapp_driver, gmail_driver


def main():
    whatsapp_driver = None
    gmail_driver = None
    try:
        while True:
            choice = display_menu()
            if choice == '0':
                print("\n👋 Exiting program. Goodbye!")
                break
            if choice not in ['1', '2', '3']:
                print("\n❌ Invalid choice! Please try again.")
                continue
            
            success, whatsapp_driver, gmail_driver = run_sending_process(
                choice, whatsapp_driver, gmail_driver
            )
    finally:
        # Clean up browser instances upon exit
        if whatsapp_driver:
            print("\n🧹 Closing WhatsApp browser session...")
            try:
                whatsapp_driver.quit()
            except:
                pass
        if gmail_driver:
            print("🧹 Closing Gmail browser session...")
            try:
                gmail_driver.quit()
            except:
                pass


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n⚠️  Program interrupted by user. Exiting...")
    except Exception as e:
        print(f"\n❌ Unexpected error: {str(e)}")
