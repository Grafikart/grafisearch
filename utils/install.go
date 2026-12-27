package utils

import (
	"bytes"
	"fmt"
	"os"
	"os/exec"
	"os/user"
	"path/filepath"
	"runtime"
	"strings"
	"text/template"

	"github.com/fatih/color"
)

type appInfo struct {
	Path string
}

// InstallApp installs and starts or restarts the user service.
func InstallApp(linuxService string, macOSService string) error {
	switch runtime.GOOS {
	case "darwin", "linux":
	default:
		return fmt.Errorf("système d'exploitation non géré %s", runtime.GOOS)
	}

	currentUser, err := user.Current()
	if err != nil {
		return fmt.Errorf("impossible de récupérer l'utilisateur courant %w", err)
	}
	executable, err := os.Executable()
	if err != nil {
		return fmt.Errorf("impossible de récupérer le chemin de l'exécutable %w", err)
	}

	if runtime.GOOS == "darwin" {
		return installLaunchAgent(macOSService, currentUser.HomeDir, currentUser.Uid, executable)
	}
	return installSystemdUserService(linuxService, currentUser.HomeDir, executable)
}

func installLaunchAgent(tpl, home, uid, executable string) error {
	const label = "com.grafikart.grafisearch"
	plistPath := filepath.Join(home, "Library/LaunchAgents", label+".plist")
	domain := "gui/" + uid
	target := domain + "/" + label
	// Write the new configuration before stopping the service.
	if err := writeService(tpl, plistPath, executable); err != nil {
		return err
	}
	// Unload the agent only if it is already loaded.
	if exec.Command("launchctl", "print", target).Run() == nil {
		if err := runServiceCommand(exec.Command("launchctl", "bootout", target), "arrêter"); err != nil {
			return err
		}
	}
	// RunAtLoad starts Grafisearch when the agent is loaded.
	if err := runServiceCommand(exec.Command("launchctl", "bootstrap", domain, plistPath), "démarrer"); err != nil {
		return err
	}

	color.Green("Le service a été installé dans %s et activé !\n", plistPath)
	fmt.Println("\nPour le désactiver :")
	color.Blue("launchctl bootout %s", target)
	return nil
}

func installSystemdUserService(tpl, home, executable string) error {
	const unit = "grafisearch.service"
	unitPath := filepath.Join(home, ".config/systemd/user", unit)
	if err := writeService(tpl, unitPath, quoteSystemdExecutable(executable)); err != nil {
		return err
	}
	// Enable the unit for future user sessions.
	if err := runServiceCommand(exec.Command("systemctl", "enable", "--user", unit), "activer"); err != nil {
		return err
	}
	// Restart also starts an inactive unit.
	if err := runServiceCommand(exec.Command("systemctl", "restart", "--user", unit), "démarrer ou redémarrer"); err != nil {
		return err
	}

	color.Green("Le service a été installé dans %s, activé et démarré !\n", unitPath)
	fmt.Println("\nPour le désactiver :")
	color.Blue("systemctl disable --now --user %s", unit)
	return nil
}

// quoteSystemdExecutable keeps the path in one ExecStart argument and escapes specifiers.
func quoteSystemdExecutable(path string) string {
	escaped := strings.NewReplacer(
		`\`, `\\`,
		`"`, `\"`,
		"\n", `\n`,
		"\r", `\r`,
		"\t", `\t`,
		"%", "%%",
	).Replace(path)
	return `"` + escaped + `"`
}

// writeService renders the configuration before atomically replacing the destination.
func writeService(tpl, dest, executable string) error {
	t, err := template.New("service").Parse(tpl)
	if err != nil {
		return fmt.Errorf("impossible de parser le template %w", err)
	}
	var rendered bytes.Buffer
	if err := t.Execute(&rendered, appInfo{Path: executable}); err != nil {
		return fmt.Errorf("impossible de générer le fichier de service %s %w", dest, err)
	}

	dir := filepath.Dir(dest)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return fmt.Errorf("impossible de créer le répertoire des services utilisateur %s %w", dir, err)
	}
	// Use the destination directory so the rename stays on the same filesystem.
	file, err := os.CreateTemp(dir, ".grafisearch-*")
	if err != nil {
		return fmt.Errorf("impossible de créer un fichier temporaire dans %s %w", dir, err)
	}
	defer os.Remove(file.Name())

	_, writeErr := rendered.WriteTo(file)
	closeErr := file.Close()
	if writeErr != nil {
		return fmt.Errorf("impossible d'écrire le fichier de service %s %w", dest, writeErr)
	}
	if closeErr != nil {
		return fmt.Errorf("impossible de fermer le fichier de service %s %w", dest, closeErr)
	}
	if err := os.Rename(file.Name(), dest); err != nil {
		return fmt.Errorf("impossible de remplacer le fichier de service %s %w", dest, err)
	}
	return nil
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
