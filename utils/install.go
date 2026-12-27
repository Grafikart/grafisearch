package utils

import (
	"bytes"
	_ "embed"
	"fmt"
	"os"
	"os/exec"
	"os/user"
	"path/filepath"
	"runtime"
	"text/template"

	"github.com/fatih/color"
)

type appInfo struct {
	Path string
}

// InstallApp installs and starts or restarts the user service.
func InstallApp(linuxService string, macOSService string) error {
	var err error
	user, err := user.Current()
	if err != nil {
		return fmt.Errorf("impossible de récupérer l'utilisateur courant %w", err)
	}
	home := user.HomeDir
	switch runtime.GOOS {
	case "darwin":
		const label = "com.grafikart.grafisearch"
		plistPath := filepath.Join(home, "Library/LaunchAgents", label+".plist")
		domain := "gui/" + user.Uid
		target := domain + "/" + label
		// Write the new configuration before stopping the service.
		if err := writeService(macOSService, plistPath); err != nil {
			return err
		}
		// Unload the agent only if it is already loaded.
		if exec.Command("launchctl", "print", target).Run() == nil {
			if err := runServiceCommand(exec.Command("launchctl", "bootout", target), "arrêter"); err != nil {
				return err
			}
		}
		// RunAtLoad starts Grafisearch when the agent is loaded.
		err = runServiceCommand(exec.Command("launchctl", "bootstrap", domain, plistPath), "démarrer")
		if err == nil {
			color.Green("Le service a été installé dans %s et activé !\n", plistPath)
			fmt.Println("")
			fmt.Println("Pour le désactiver :")
			color.Blue("launchctl bootout %s", target)
		}
	case "linux":
		const unit = "grafisearch.service"
		unitDir := filepath.Join(home, ".config/systemd/user")
		if err := os.MkdirAll(unitDir, 0755); err != nil {
			return fmt.Errorf("impossible de créer le répertoire des services utilisateur %w", err)
		}
		linuxPath := filepath.Join(unitDir, unit)
		if err := writeService(linuxService, linuxPath); err != nil {
			return err
		}
		// Enable the unit for future user sessions.
		if err := runServiceCommand(exec.Command("systemctl", "enable", "--user", unit), "activer"); err != nil {
			return err
		}
		// Restart also starts an inactive unit.
		err = runServiceCommand(exec.Command("systemctl", "restart", "--user", unit), "démarrer ou redémarrer")
		if err == nil {
			color.Green("Le service a été installé dans %s, activé et démarré !\n", linuxPath)
			fmt.Println("")
			fmt.Println("Pour le désactiver :")
			color.Blue("systemctl disable --now --user %s", unit)
		}
	default:
		return fmt.Errorf("système d'exploitation non géré %s", runtime.GOOS)
	}
	return err
}

// writeService renders the service configuration with the executable path.
func writeService(tpl string, dest string) error {
	exePath, err := getCurrentExecPath()
	if err != nil {
		return err
	}

	t, err := template.New("service").Parse(tpl)
	if err != nil {
		return fmt.Errorf("impossible de parser le template %w", err)
	}

	f, err := os.Create(dest)
	if err != nil {
		return fmt.Errorf("impossible de créer le fichier de service %w", err)
	}

	// Close the file even if rendering fails.
	renderErr := t.Execute(f, appInfo{Path: exePath})
	closeErr := f.Close()
	if renderErr != nil {
		return fmt.Errorf("impossible d'écrire le fichier de service %w", renderErr)
	}
	return closeErr
}

// runServiceCommand runs a service command and reports stderr on failure.
func runServiceCommand(cmd *exec.Cmd, action string) error {
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("impossible de %s le service %s %w", action, stderr.String(), err)
	}
	return nil
}

// getCurrentExecPath returns the absolute path to the running executable.
func getCurrentExecPath() (dir string, err error) {
	path, err := exec.LookPath(os.Args[0])
	if err != nil {
		return "", err
	}

	absPath, err := filepath.Abs(path)
	if err != nil {
		return "", err
	}

	return absPath, nil
}
